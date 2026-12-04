import express from 'express';
import { CartItem } from '../models/CartItem.js';
import { Product } from '../models/Product.js';
import { DeliveryOption } from '../models/DeliveryOption.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAuth);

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

router.post('/', async (req, res, next) => {
  try {
    const { productId, quantity } = req.body;
    const product = await Product.findByPk(productId);
    if (!product) return res.status(400).json({ error: 'Product not found' });

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
      return res.status(400).json({ error: 'Quantity must be an integer between 1 and 10' });
    }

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
