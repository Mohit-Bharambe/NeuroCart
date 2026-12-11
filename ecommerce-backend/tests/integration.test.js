import test from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'neurocart-integration-test-secret';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';

const [
  { default: app },
  { sequelize },
  { Product },
  { DeliveryOption },
  { Order }
] = await Promise.all([
  import('../server.js'),
  import('../models/index.js'),
  import('../models/Product.js'),
  import('../models/DeliveryOption.js'),
  import('../models/Order.js')
]);

test('authenticated cart and order routes enforce ownership and preserve data on failure', async (t) => {
  await sequelize.sync({ force: true });

  const server = app.listen(0);
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });

  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await sequelize.close();
  });

  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const request = async (path, { token, ...options } = {}) => {
    const headers = { 'content-type': 'application/json', ...options.headers };
    if (token) headers.authorization = `Bearer ${token}`;
    const response = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body)
    });
    const body = response.status === 204 ? null : await response.json();
    return { status: response.status, body };
  };

  const health = await request('/health');
  assert.equal(health.status, 200);
  assert.deepEqual(health.body, { status: 'ok', database: 'connected' });
  const headersResponse = await fetch(`${baseUrl}/health`);
  assert.equal(headersResponse.headers.get('x-powered-by'), null);
  assert.equal(headersResponse.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(headersResponse.headers.get('x-frame-options'), 'DENY');
  const blockedOrigin = await fetch(`${baseUrl}/health`, {
    headers: { origin: 'https://untrusted.example.test' }
  });
  assert.equal(blockedOrigin.status, 403);
  assert.deepEqual(await blockedOrigin.json(), { error: 'Origin is not allowed by CORS' });
  const allowedOrigin = await fetch(`${baseUrl}/health`, {
    headers: { origin: 'http://localhost:5173' }
  });
  assert.equal(allowedOrigin.status, 200);
  assert.equal(allowedOrigin.headers.get('access-control-allow-origin'), 'http://localhost:5173');

  for (const [path, method, body] of [
    ['/api/cart-items', 'GET'],
    ['/api/cart-items', 'POST', { productId: '00000000-0000-4000-8000-000000000001', quantity: 1 }],
    ['/api/cart-items/sync', 'POST', { items: [] }],
    ['/api/payment-summary', 'GET'],
    ['/api/orders', 'GET'],
    ['/api/orders', 'POST', { shippingAddress: {} }]
  ]) {
    assert.equal((await request(path, { method, body })).status, 401, `${method} ${path} must require authentication`);
  }

  const register = async (email) => {
    const result = await request('/api/auth/register', {
      method: 'POST',
      body: { name: 'Test User', email, password: 'Test-password-123' }
    });
    assert.equal(result.status, 201);
    return result.body;
  };

  const first = await register('first@example.test');
  const second = await register('second@example.test');

  const currentUser = await request('/api/auth/me', { token: first.token });
  assert.equal(currentUser.status, 200);
  assert.deepEqual(currentUser.body, {
    id: first.user.id,
    name: 'Test User',
    email: 'first@example.test'
  });
  assert.equal((await request('/api/auth/me')).status, 401);
  assert.equal((await request('/api/auth/login', {
    method: 'POST',
    body: { email: 'first@example.test', password: 'x'.repeat(129) }
  })).status, 400);

  const product = await Product.create({
    name: 'Integration Test Product',
    image: 'images/test-product.png',
    rating: { stars: 4.5, count: 12 },
    priceCents: 2000,
    keywords: ['test', 'integration']
  });
  await DeliveryOption.create({ id: '1', deliveryDays: 3, priceCents: 500 });

  const greetingResponse = await request('/api/ai/chat', {
    method: 'POST',
    body: { message: 'Hi' }
  });
  assert.equal(greetingResponse.status, 200);
  assert.match(greetingResponse.body.response, /what are you shopping for/i);
  assert.deepEqual(greetingResponse.body.products, []);

  process.env.AI_API_KEY = '';
  process.env.AI_MODEL = '';
  const aiFallback = await request('/api/ai/chat', {
    method: 'POST',
    body: { message: 'Integration Test Product' }
  });
  assert.equal(aiFallback.status, 200);
  assert.equal(aiFallback.body.products[0].id, product.id);

  const budgetShoe = await Product.create({
    name: 'Budget Running Shoes',
    image: 'images/budget-shoes.png',
    rating: { stars: 4.2, count: 18 },
    priceCents: 45000,
    keywords: ['running shoes', 'footwear']
  });
  const premiumShoe = await Product.create({
    name: 'Premium Running Shoes',
    image: 'images/premium-shoes.png',
    rating: { stars: 4.8, count: 90 },
    priceCents: 125000,
    keywords: ['running shoes', 'footwear']
  });
  const budgetResults = await request('/api/ai/chat', {
    method: 'POST',
    body: { message: 'running shoes under ₹500' }
  });
  assert.equal(budgetResults.status, 200);
  assert.ok(budgetResults.body.products.length > 0);
  assert.ok(budgetResults.body.products.every((item) => item.priceCents <= 50000));
  assert.ok(budgetResults.body.products.some((item) => item.id === budgetShoe.id));
  assert.ok(budgetResults.body.products.every((item) => item.name !== 'Premium Running Shoes'));

  const contextualResults = await request('/api/ai/chat', {
    method: 'POST',
    body: {
      message: 'show me cheaper ones',
      history: [
        { role: 'user', content: 'I am looking for running shoes' },
        { role: 'assistant', content: 'Here are some running shoes.', productIds: [premiumShoe.id] }
      ]
    }
  });
  assert.equal(contextualResults.status, 200);
  assert.ok(contextualResults.body.products.length > 0, JSON.stringify(contextualResults.body));
  assert.ok(contextualResults.body.products.every((item) => item.keywords.includes('running shoes')));
  assert.ok(contextualResults.body.products.every((item) => item.price < premiumShoe.priceCents / 100));

  const noBudgetResults = await request('/api/ai/chat', {
    method: 'POST',
    body: { message: 'running shoes under ₹100' }
  });
  assert.equal(noBudgetResults.status, 200);
  assert.equal(noBudgetResults.body.products.length, 0);
  assert.match(noBudgetResults.body.response, /within that budget/i);

  // AI provider output is constrained to real catalog products and the user's budget.
  const originalFetch = globalThis.fetch;
  const previousAIEnv = {
    key: process.env.AI_API_KEY,
    model: process.env.AI_MODEL,
    baseUrl: process.env.AI_API_BASE_URL
  };
  process.env.AI_API_KEY = 'integration-test-key';
  process.env.AI_MODEL = 'integration-test-model';
  process.env.AI_API_BASE_URL = 'https://mock-ai.test/v1';
  globalThis.fetch = async (url, options) => {
    if (String(url).startsWith('https://mock-ai.test/')) {
      return new Response(JSON.stringify({
        choices: [{
          message: {
            content: JSON.stringify({
              response: 'Here are the shoes I recommend.',
              productIds: [budgetShoe.id, (await Product.findOne({ where: { name: 'Premium Running Shoes' } })).id, 'invented-product-id']
            })
          }
        }]
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    return originalFetch(url, options);
  };
  try {
    const providerResults = await request('/api/ai/chat', {
      method: 'POST',
      body: { message: 'running shoes under ₹500' }
    });
    assert.equal(providerResults.status, 200);
    assert.deepEqual(providerResults.body.products.map((item) => item.id), [budgetShoe.id]);

    // A provider outage must degrade to catalog matching, not fail the chat request.
    globalThis.fetch = async (url, options) => {
      if (String(url).startsWith('https://mock-ai.test/')) throw new Error('mock provider offline');
      return originalFetch(url, options);
    };
    const providerFallback = await request('/api/ai/chat', {
      method: 'POST',
      body: { message: 'running shoes under ₹500' }
    });
    assert.equal(providerFallback.status, 200);
    assert.equal(providerFallback.body.products[0].id, budgetShoe.id);
    assert.match(providerFallback.body.response, /temporarily unavailable/i);
  } finally {
    globalThis.fetch = originalFetch;
    process.env.AI_API_KEY = previousAIEnv.key || '';
    process.env.AI_MODEL = previousAIEnv.model || '';
    if (previousAIEnv.baseUrl === undefined) delete process.env.AI_API_BASE_URL;
    else process.env.AI_API_BASE_URL = previousAIEnv.baseUrl;
  }

  assert.equal((await request('/api/ai/chat', {
    method: 'POST',
    body: { message: '' }
  })).status, 400);

  const unownedProduct = await Product.create({
    name: 'Another Test Product',
    image: 'images/another-test-product.png',
    rating: { stars: 4, count: 3 },
    priceCents: 1500,
    keywords: ['test']
  });

  assert.equal((await request('/api/cart-items')).status, 401);

  assert.equal((await request('/api/cart-items', {
    token: first.token,
    method: 'POST',
    body: { productId: product.id, quantity: 2 }
  })).status, 201);

  assert.equal((await request('/api/cart-items', {
    token: second.token,
    method: 'POST',
    body: { productId: product.id, quantity: 1 }
  })).status, 201);

  const firstCart = await request('/api/cart-items', { token: first.token });
  const secondCart = await request('/api/cart-items', { token: second.token });
  assert.equal(firstCart.body.length, 1);
  assert.equal(firstCart.body[0].quantity, 2);
  assert.equal(secondCart.body.length, 1);
  assert.equal(secondCart.body[0].quantity, 1);

  // The cart accepts quantities up to 10 and rejects any operation above that limit.
  assert.equal((await request('/api/cart-items', {
    token: first.token,
    method: 'POST',
    body: { productId: product.id, quantity: 8 }
  })).status, 201);
  assert.equal((await request('/api/cart-items', {
    token: first.token,
    method: 'POST',
    body: { productId: product.id, quantity: 1 }
  })).status, 400);
  assert.equal((await request(`/api/cart-items/${product.id}`, {
    token: first.token,
    method: 'PUT',
    body: { quantity: 11 }
  })).status, 400);
  assert.equal((await request('/api/cart-items', { token: first.token })).body[0].quantity, 10);
  assert.equal((await request(`/api/cart-items/${product.id}`, {
    token: first.token,
    method: 'PUT',
    body: { quantity: 2 }
  })).status, 200);

  assert.equal((await request(`/api/cart-items/${unownedProduct.id}`, {
    token: second.token,
    method: 'PUT',
    body: { quantity: 5 }
  })).status, 404);
  assert.equal((await request(`/api/cart-items/${product.id}`, {
    token: second.token,
    method: 'DELETE'
  })).status, 204);
  assert.equal((await request(`/api/cart-items/${product.id}`, {
    token: second.token,
    method: 'DELETE'
  })).status, 404);
  assert.equal((await request('/api/cart-items', { token: first.token })).body.length, 1);

  const address = {
    fullName: 'Test User',
    address: '123 Test Street',
    city: 'Ahmedabad',
    postalCode: '380001'
  };

  assert.equal((await request('/api/orders', {
    token: first.token,
    method: 'POST',
    body: { shippingAddress: address, couponCode: 'NOT-A-COUPON' }
  })).status, 400);
  assert.equal((await request('/api/cart-items', { token: first.token })).body.length, 1);

  const rejectedOrder = await request('/api/orders', {
    token: first.token,
    method: 'POST',
    body: { shippingAddress: { ...address, city: ' ' }, couponCode: 'NEURO20' }
  });
  assert.equal(rejectedOrder.status, 400);
  assert.equal((await request('/api/cart-items', { token: first.token })).body.length, 1);
  assert.equal(await Order.count({ where: { userId: first.user.id } }), 0);

  const successfulOrder = await request('/api/orders', {
    token: first.token,
    method: 'POST',
    body: { shippingAddress: address, couponCode: 'NEURO20' }
  });
  assert.equal(successfulOrder.status, 201);
  assert.equal(successfulOrder.body.totalCostCents, 3960);
  assert.equal(successfulOrder.body.payment.status, 'success');

  assert.equal((await request('/api/cart-items', { token: first.token })).body.length, 0);
  assert.equal((await request('/api/cart-items', { token: second.token })).body.length, 0);

  const otherUserOrder = await request(`/api/orders/${successfulOrder.body.id}`, {
    token: second.token
  });
  assert.equal(otherUserOrder.status, 404);

  const ownOrder = await request(`/api/orders/${successfulOrder.body.id}`, {
    token: first.token
  });
  assert.equal(ownOrder.status, 200);
  assert.equal(ownOrder.body.userId, first.user.id);

  const emptyCartOrder = await request('/api/orders', {
    token: first.token,
    method: 'POST',
    body: { shippingAddress: address }
  });
  assert.equal(emptyCartOrder.status, 400);

  const firstSync = await request('/api/cart-items/sync', {
    token: first.token,
    method: 'POST',
    body: { items: [{ productId: product.id, quantity: 3 }, { productId: unownedProduct.id, quantity: 1 }] }
  });
  assert.equal(firstSync.status, 200);
  assert.equal(firstSync.body.length, 2);

  const retrySync = await request('/api/cart-items/sync', {
    token: first.token,
    method: 'POST',
    body: { items: [{ productId: product.id, quantity: 3 }, { productId: unownedProduct.id, quantity: 1 }] }
  });
  assert.equal(retrySync.status, 200);
  assert.equal(retrySync.body.length, 2);
  assert.equal(retrySync.body.find((item) => item.productId === product.id).quantity, 3);
  assert.equal(retrySync.body.find((item) => item.productId === unownedProduct.id).quantity, 1);

  const invalidSync = await request('/api/cart-items/sync', {
    token: first.token,
    method: 'POST',
    body: { items: [{ productId: 'missing-product', quantity: 1 }] }
  });
  assert.equal(invalidSync.status, 400);
  assert.equal((await request('/api/cart-items', {
    token: first.token,
    method: 'POST',
    body: { productId: 'not-a-valid-id', quantity: 1 }
  })).status, 400);
  assert.equal((await request('/api/cart-items/not-a-valid-id', {
    token: first.token,
    method: 'DELETE'
  })).status, 400);
  assert.equal((await request('/api/orders/not-a-valid-id', { token: first.token })).status, 400);
  assert.equal((await request('/api/cart-items', { token: first.token })).body.length, 2);

  const firstOrders = await request('/api/orders', { token: first.token });
  const secondOrders = await request('/api/orders', { token: second.token });
  assert.equal(firstOrders.body.length, 1);
  assert.deepEqual(secondOrders.body, []);
  assert.equal(successfulOrder.body.payment.provider, 'simulation');

  const productCountBeforeResetAttempt = await Product.count();
  const previousNodeEnv = process.env.NODE_ENV;
  for (const environment of ['staging', 'production']) {
    process.env.NODE_ENV = environment;
    assert.equal((await request('/api/reset', { method: 'POST' })).status, 404);
    assert.equal(await Product.count(), productCountBeforeResetAttempt);
  }
  process.env.NODE_ENV = previousNodeEnv;
});
