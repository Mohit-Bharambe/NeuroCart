import express from 'express';
import { CartItem } from '../models/CartItem.js';
import { Product } from '../models/Product.js';
import { DeliveryOption } from '../models/DeliveryOption.js';
import { requireAuth } from '../middleware/auth.js';
import { sequelize } from '../models/index.js';

const router = express.Router();
router.use(requireAuth);

const UUID_PATTERN = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const LEGACY_DEMO_PRODUCT_ID_PATTERN = /^new-prod-\d+-\d+$/;
const isValidProductId = (value) => typeof value === 'string' &&
  (UUID_PATTERN.test(value) || LEGACY_DEMO_PRODUCT_ID_PATTERN.test(value));

router.get('/', async (req, res, next) => {
  try {
    const expand = req.query.expand;
    let cartItems = await CartItem.findAll({ where: { userId: req.user.id } });

    if (expand === 'product') {
      cartItems = await Promise.all(cartItems.map(async (item) => ({
        ...item.toJSON(),
        product: await Product.findByPk(item.productId)
      })));
    }

    return res.json(cartItems);
  } catch (error) {
    return next(error);
  }
});

// Merge a guest cart safely. Taking the greater quantity makes retries idempotent,
// so a flaky connection cannot accidentally add the same guest items twice.
router.post('/sync', async (req, res, next) => {
  try {
    if (!Array.isArray(req.body?.items) || req.body.items.length > 100) {
      return res.status(400).json({ error: 'Cart items must be an array of at most 100 items' });
    }

    const mergedItems = new Map();
    for (const item of req.body.items) {
      const productId = item?.productId || item?.id;
      const quantity = item?.quantity ?? 1;
      if (!isValidProductId(productId) ||
          !Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
        return res.status(400).json({ error: 'Each cart item needs a valid product ID and quantity from 1 to 10' });
      }
      mergedItems.set(productId, Math.max(mergedItems.get(productId) || 0, quantity));
    }

    const productIds = [...mergedItems.keys()];
    const products = await Product.findAll({ where: { id: productIds } });
    if (products.length !== productIds.length) {
      return res.status(400).json({ error: 'One or more cart products are unavailable' });
    }

    const deliveryOption = await DeliveryOption.findByPk('1') ||
      await DeliveryOption.findOne();
    if (productIds.length > 0 && !deliveryOption) {
      return res.status(503).json({ error: 'Delivery options are not available yet' });
    }

    const applyMerge = async (transaction = null) => {
      const options = transaction ? { transaction } : {};
      for (const [productId, guestQuantity] of mergedItems) {
        const existing = await CartItem.findOne({
          where: { productId, userId: req.user.id },
          ...options
        });
        if (existing) {
          existing.quantity = Math.max(existing.quantity, guestQuantity);
          await existing.save(options);
        } else {
          await CartItem.create({
            productId,
            userId: req.user.id,
            quantity: guestQuantity,
            deliveryOptionId: deliveryOption.id
          }, options);
        }
      }
      return CartItem.findAll({
        where: { userId: req.user.id },
        ...options
      });
    };

    const cartItems = sequelize.getDialect() === 'sqlite'
      ? await applyMerge()
      : await sequelize.transaction(applyMerge);

    return res.json(cartItems);
  } catch (error) {
    return next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { productId, quantity } = req.body;
    if (!isValidProductId(productId)) return res.status(400).json({ error: 'Invalid product ID' });
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
      return res.status(400).json({ error: 'Quantity must be an integer between 1 and 10' });
    }

    const product = await Product.findByPk(productId);
    if (!product) return res.status(400).json({ error: 'Product not found' });

    let cartItem = await CartItem.findOne({
      where: { productId, userId: req.user.id }
    });

    if (cartItem) {
      if (cartItem.quantity + quantity > 10) {
        return res.status(400).json({ error: 'Maximum quantity per product is 10' });
      }
      cartItem.quantity += quantity;
      await cartItem.save();
    } else {
      cartItem = await CartItem.create({
        productId,
        userId: req.user.id,
        quantity,
        deliveryOptionId: '1'
      });
    }

    return res.status(201).json(cartItem);
  } catch (error) {
    return next(error);
  }
});

router.put('/:productId', async (req, res, next) => {
  try {
    const { productId } = req.params;
    const { quantity, deliveryOptionId } = req.body;
    if (!isValidProductId(productId)) return res.status(400).json({ error: 'Invalid product ID' });
    const cartItem = await CartItem.findOne({
      where: { productId, userId: req.user.id }
    });

    if (!cartItem) return res.status(404).json({ error: 'Cart item not found' });

    if (quantity !== undefined) {
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
        return res.status(400).json({ error: 'Quantity must be an integer between 1 and 10' });
      }
      cartItem.quantity = quantity;
    }

    if (deliveryOptionId !== undefined) {
      const deliveryOption = await DeliveryOption.findByPk(deliveryOptionId);
      if (!deliveryOption) return res.status(400).json({ error: 'Invalid delivery option' });
      cartItem.deliveryOptionId = deliveryOptionId;
    }

    await cartItem.save();
    return res.json(cartItem);
  } catch (error) {
    return next(error);
  }
});

router.delete('/:productId', async (req, res, next) => {
  try {
    const { productId } = req.params;
    if (!isValidProductId(productId)) return res.status(400).json({ error: 'Invalid product ID' });
    const cartItem = await CartItem.findOne({
      where: { productId, userId: req.user.id }
    });

    if (!cartItem) return res.status(404).json({ error: 'Cart item not found' });
    await cartItem.destroy();
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

export default router;
