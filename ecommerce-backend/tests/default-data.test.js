import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultProducts } from '../defaultData/defaultProducts.js';
import { defaultCart } from '../defaultData/defaultCart.js';
import { defaultOrders } from '../defaultData/defaultOrders.js';

const UUID_PATTERN = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

test('all seeded product and order identifiers fit their UUID database columns', () => {
  const productIds = defaultProducts.map((product) => product.id);
  const orderIds = defaultOrders.map((order) => order.id);
  const referencedProductIds = [
    ...defaultCart.map((item) => item.productId),
    ...defaultOrders.flatMap((order) => order.products.map((item) => item.productId))
  ];

  assert.ok(productIds.every((id) => UUID_PATTERN.test(id)));
  assert.equal(new Set(productIds).size, productIds.length);
  assert.ok(orderIds.every((id) => UUID_PATTERN.test(id)));
  assert.ok(referencedProductIds.every((id) => UUID_PATTERN.test(id)));
});

test('generated demo product IDs are stable UUIDs across seed loads', async () => {
  const { defaultProducts: secondLoad } = await import('../defaultData/defaultProducts.js');
  assert.deepEqual(defaultProducts.map(({ id }) => id), secondLoad.map(({ id }) => id));
});
