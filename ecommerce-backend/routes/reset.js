import express from 'express';
import { sequelize } from '../models/index.js';
import { Product } from '../models/Product.js';
import { DeliveryOption } from '../models/DeliveryOption.js';
import { CartItem } from '../models/CartItem.js';
import { Order } from '../models/Order.js';
import { defaultProducts } from '../defaultData/defaultProducts.js';
import { defaultDeliveryOptions } from '../defaultData/defaultDeliveryOptions.js';
import { defaultCart } from '../defaultData/defaultCart.js';
import { defaultOrders } from '../defaultData/defaultOrders.js';

const router = express.Router();

router.post('/', async (req, res, next) => {
  if (!['development', 'test'].includes(process.env.NODE_ENV)) {
    return res.status(404).json({ error: 'Not found' });
  }

  try {
    await sequelize.sync({ force: true });
    const timestamp = Date.now();
    const withTimestamps = (records) => records.map((record, index) => ({
      ...record,
      createdAt: new Date(timestamp + index),
      updatedAt: new Date(timestamp + index)
    }));

    await Product.bulkCreate(withTimestamps(defaultProducts));
    await DeliveryOption.bulkCreate(withTimestamps(defaultDeliveryOptions));
    await CartItem.bulkCreate(withTimestamps(defaultCart));
    await Order.bulkCreate(withTimestamps(defaultOrders));

    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

export default router;
