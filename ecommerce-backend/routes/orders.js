import express from 'express';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { DeliveryOption } from '../models/DeliveryOption.js';
import { CartItem } from '../models/CartItem.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAuth);

async function expandOrderProducts(order) {
  const products = await Promise.all(order.products.map(async (item) => ({
    ...item,
    product: await Product.findByPk(item.productId)
  })));
  return { ...order.toJSON(), products };
}

router.get('/', async (req, res, next) => {
  try {
    let orders = await Order.findAll({
      where: { userId: req.user.id },
      order: [['orderTimeMs', 'DESC']]
    });

    if (req.query.expand === 'products') {
      orders = await Promise.all(orders.map(expandOrderProducts));
    }
    return res.json(orders);
  } catch (error) {
    return next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const cartItems = await CartItem.findAll({
      where: { userId: req.user.id }
    });

    if (cartItems.length === 0) {
      return res.status(400).json({ error: 'Cart is empty' });
    }

    let totalCostCents = 0;
    const products = await Promise.all(cartItems.map(async (item) => {
      const product = await Product.findByPk(item.productId);
      const deliveryOption = await DeliveryOption.findByPk(item.deliveryOptionId);
      if (!product || !deliveryOption) {
        throw new Error('A cart item references an unavailable product or delivery option');
      }

      totalCostCents += (product.priceCents * item.quantity) + deliveryOption.priceCents;
      return {
        productId: item.productId,
        quantity: item.quantity,
        estimatedDeliveryTimeMs: Date.now() + deliveryOption.deliveryDays * 24 * 60 * 60 * 1000
      };
    }));

    totalCostCents = Math.round(totalCostCents * 1.1);
    const order = await Order.create({
      userId: req.user.id,
      orderTimeMs: Date.now(),
      totalCostCents,
      products
    });

    await CartItem.destroy({ where: { userId: req.user.id } });
    return res.status(201).json(order);
  } catch (error) {
    return next(error);
  }
});

router.get('/:orderId', async (req, res, next) => {
  try {
    let order = await Order.findOne({
      where: { id: req.params.orderId, userId: req.user.id }
    });

    if (!order) return res.status(404).json({ error: 'Order not found' });
    if (req.query.expand === 'products') {
      order = await expandOrderProducts(order);
    }
    return res.json(order);
  } catch (error) {
    return next(error);
  }
});

export default router;
