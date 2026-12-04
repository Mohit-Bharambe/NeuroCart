import express from 'express';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { DeliveryOption } from '../models/DeliveryOption.js';
import { CartItem } from '../models/CartItem.js';
import { requireAuth } from '../middleware/auth.js';
import { sequelize, saveDatabaseToFile } from '../models/index.js';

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
    const shippingAddress = req.body.shippingAddress;
    const requiredAddressFields = ['fullName', 'address', 'city', 'postalCode'];
    if (!shippingAddress || requiredAddressFields.some((field) =>
      typeof shippingAddress[field] !== 'string' || !shippingAddress[field].trim()
    )) {
      return res.status(400).json({ error: 'Complete shipping details are required' });
    }
    if (requiredAddressFields.some((field) => shippingAddress[field].trim().length > 180)) {
      return res.status(400).json({ error: 'Shipping details are too long' });
    }
    const couponCode = typeof req.body.couponCode === 'string'
      ? req.body.couponCode.trim().toUpperCase()
      : '';
    if (couponCode && couponCode !== 'NEURO20') {
      return res.status(400).json({ error: 'Invalid coupon code' });
    }

    const order = await sequelize.transaction(async (transaction) => {
      const cartItems = await CartItem.findAll({
        where: { userId: req.user.id },
        transaction
      });

      if (cartItems.length === 0) {
        const error = new Error('Cart is empty');
        error.status = 400;
        throw error;
      }

      let totalCostCents = 0;
      const products = await Promise.all(cartItems.map(async (item) => {
        const product = await Product.findByPk(item.productId, { transaction });
        const deliveryOption = await DeliveryOption.findByPk(item.deliveryOptionId, { transaction });
        if (!product || !deliveryOption) {
          const error = new Error('A cart item references an unavailable product or delivery option');
          error.status = 400;
          throw error;
        }

        totalCostCents += (product.priceCents * item.quantity) + deliveryOption.priceCents;
        return {
          productId: item.productId,
          quantity: item.quantity,
          estimatedDeliveryTimeMs: Date.now() + deliveryOption.deliveryDays * 24 * 60 * 60 * 1000
        };
      }));

      if (couponCode === 'NEURO20') totalCostCents = Math.round(totalCostCents * 0.8);
      totalCostCents = Math.round(totalCostCents * 1.1);
      const createdOrder = await Order.create({
        userId: req.user.id,
        shippingAddress,
        paymentStatus: 'simulated_success',
        orderTimeMs: Date.now(),
        totalCostCents,
        products
      }, { transaction });

      await CartItem.destroy({
        where: { userId: req.user.id },
        transaction
      });

      if (sequelize.getDialect() === 'sqlite') {
        transaction.afterCommit(() => saveDatabaseToFile(transaction.connection));
      }

      return createdOrder;
    });

    return res.status(201).json({
      ...order.toJSON(),
      payment: { provider: 'simulation', status: 'success' }
    });
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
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
