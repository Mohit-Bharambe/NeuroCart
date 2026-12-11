import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { DataTypes } from 'sequelize';
import { sequelize } from './models/index.js';
import productRoutes from './routes/products.js';
import deliveryOptionRoutes from './routes/deliveryOptions.js';
import cartItemRoutes from './routes/cartItems.js';
import orderRoutes from './routes/orders.js';
import resetRoutes from './routes/reset.js';
import paymentSummaryRoutes from './routes/paymentSummary.js';
import authRoutes from './routes/auth.js';
import aiRoutes from './routes/ai.js';
import { Product } from './models/Product.js';
import { DeliveryOption } from './models/DeliveryOption.js';
import { CartItem } from './models/CartItem.js';
import { Order } from './models/Order.js';
import { defaultProducts } from './defaultData/defaultProducts.js';
import { defaultDeliveryOptions } from './defaultData/defaultDeliveryOptions.js';
import { defaultCart } from './defaultData/defaultCart.js';
import { defaultOrders } from './defaultData/defaultOrders.js';

const app = express();
app.disable('x-powered-by');
const PORT = process.env.PORT || 3000;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const allowedOrigins = (process.env.CLIENT_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

app.use(cors({
  origin(origin, callback) {
    if (!origin || (allowedOrigins.length === 0 && process.env.NODE_ENV !== 'production') ||
        allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    const error = new Error('Origin is not allowed by CORS');
    error.status = 403;
    return callback(error);
  }
}));
app.use(express.json({ limit: '1mb' }));
app.use('/images', express.static(path.join(__dirname, 'images')));

app.use('/api/products', productRoutes);
app.use('/api/delivery-options', deliveryOptionRoutes);
app.use('/api/cart-items', cartItemRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reset', resetRoutes);
app.use('/api/payment-summary', paymentSummaryRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/ai', aiRoutes);

// Readiness probe: a healthy process with an unavailable database is not ready.
app.get('/health', async (req, res) => {
  try {
    await sequelize.authenticate();
    return res.status(200).json({ status: 'ok', database: 'connected' });
  } catch {
    return res.status(503).json({ status: 'error', database: 'disconnected' });
  }
});

/* eslint-disable no-unused-vars */
app.use((err, req, res, next) => {
  const status = Number.isInteger(err.status) && err.status >= 400 && err.status < 500
    ? err.status
    : 500;
  if (status === 500) console.error(err.stack || err);
  res.status(status).json({
    error: status === 403
      ? 'Origin is not allowed by CORS'
      : process.env.NODE_ENV === 'production' ? 'Something went wrong' : err.message
  });
});
/* eslint-enable no-unused-vars */

async function ensureOwnershipColumns() {
  const queryInterface = sequelize.getQueryInterface();
  for (const tableName of ['CartItems', 'Orders']) {
    const columns = await queryInterface.describeTable(tableName);
    if (!columns.userId) {
      await queryInterface.addColumn(tableName, 'userId', {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: 'Users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      });
    }
  }

  const orderColumns = await queryInterface.describeTable('Orders');
  if (!orderColumns.shippingAddress) {
    await queryInterface.addColumn('Orders', 'shippingAddress', {
      type: DataTypes.JSON,
      allowNull: true
    });
  }
  if (!orderColumns.paymentStatus) {
    await queryInterface.addColumn('Orders', 'paymentStatus', {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'simulated_success'
    });
  }
}

export async function startServer() {
  try {
    if (process.env.NODE_ENV === 'production') {
      if (!process.env.JWT_SECRET) {
        throw new Error('JWT_SECRET must be configured in production');
      }
      if (allowedOrigins.length === 0) {
        throw new Error('CLIENT_ORIGIN must contain at least one allowed frontend origin in production');
      }
    }

    await sequelize.sync();
    await ensureOwnershipColumns();

    const shouldSeedDemoData = await Product.count() === 0;
    if (shouldSeedDemoData) {
      const timestamp = Date.now();
      const withTimestamps = (records) => records.map((record, index) => ({
        ...record,
        createdAt: new Date(timestamp + index),
        updatedAt: new Date(timestamp + index)
      }));

      await Product.bulkCreate(withTimestamps(defaultProducts));
      console.log('Default product catalog added to the database.');
    }

    if (await DeliveryOption.count() === 0) {
      const timestamp = Date.now();
      const withTimestamps = (records) => records.map((record, index) => ({
        ...record,
        createdAt: new Date(timestamp + index),
        updatedAt: new Date(timestamp + index)
      }));
      await DeliveryOption.bulkCreate(withTimestamps(defaultDeliveryOptions));
      console.log('Default delivery options added to the database.');
    }

    if (shouldSeedDemoData) {
      const timestamp = Date.now();
      const withTimestamps = (records) => records.map((record, index) => ({
        ...record,
        createdAt: new Date(timestamp + index),
        updatedAt: new Date(timestamp + index)
      }));
      await CartItem.bulkCreate(withTimestamps(defaultCart));
      await Order.bulkCreate(withTimestamps(defaultOrders));
    }

    return app.listen(PORT, () => console.log(`Server is running on port ${PORT}`));
  } catch (error) {
    console.error('Server failed to start:', error);
    process.exitCode = 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  startServer();
}

export default app;
