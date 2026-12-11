import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'neurocart-ai-matching-test-secret';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';

const [{ default: app }, { sequelize }, { Product }] = await Promise.all([
  import('../server.js'),
  import('../models/index.js'),
  import('../models/Product.js'),
]);
const { defaultProducts } = await import('../defaultData/defaultProducts.js');

const DATABASE_PATH = 'database.sqlite';

function sha256File(filePath) {
  const bytes = readFileSync(filePath);
  return createHash('sha256').update(bytes).digest('hex');
}

async function setup(t, { seedCatalog = true } = {}) {
  await sequelize.sync({ force: true });
  if (seedCatalog) {
    await Product.bulkCreate(defaultProducts);
  }

  const server = app.listen(0);
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });

  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const request = async (path, { token, ...options } = {}) => {
    const headers = { 'content-type': 'application/json', ...options.headers };
    if (token) headers.authorization = `Bearer ${token}`;
    const response = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
    const body = response.status === 204 ? null : await response.json();
    return { status: response.status, body };
  };

  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    // sequelize is a shared singleton; do not close it here or subsequent
    // tests in the same process will fail with "connection manager was closed".
  });

  return { baseUrl, request };
}

test('AI: ball must match basketball but never ballet', async (t) => {
  const { request } = await setup(t);

  const ballResponse = await request('/api/ai/chat', {
    method: 'POST',
    body: { message: 'ball' },
  });
  assert.equal(ballResponse.status, 200);
  const ballNames = ballResponse.body.products.map((p) => p.name);
  assert.ok(ballNames.some((name) => name.includes('Basketball')), `Expected basketball in results, got: ${JSON.stringify(ballNames)}`);
  assert.ok(!ballNames.some((name) => name.includes('Ballet')), `Ballet must not match "ball", got: ${JSON.stringify(ballNames)}`);
});

test('AI: men must match mens products but never womens products', async (t) => {
  const { request } = await setup(t);

  const menResponse = await request('/api/ai/chat', {
    method: 'POST',
    body: { message: 'men' },
  });
  assert.equal(menResponse.status, 200);
  const menNames = menResponse.body.products.map((p) => p.name);
  assert.ok(menNames.some((name) => name.includes("Men's")), `Expected men's products, got: ${JSON.stringify(menNames)}`);
  assert.ok(!menNames.some((name) => name.includes("Women's")), `Women's products must not match "men", got: ${JSON.stringify(menNames)}`);
});

test('AI: singular/plural matching (socks)', async (t) => {
  const { request } = await setup(t);

  const socksResponse = await request('/api/ai/chat', {
    method: 'POST',
    body: { message: 'socks' },
  });
  assert.equal(socksResponse.status, 200);
  assert.ok(socksResponse.body.products.length > 0, 'Expected sock matches');
  assert.ok(socksResponse.body.products.some((p) => p.name.includes('Socks')), `Expected socks product, got: ${JSON.stringify(socksResponse.body.products.map((p) => p.name))}`);
});

test('AI: exact product name match', async (t) => {
  const { request } = await setup(t);

  const response = await request('/api/ai/chat', {
    method: 'POST',
    body: { message: "Black and Gray Athletic Cotton Socks - 6 Pairs" },
  });
  assert.equal(response.status, 200);
  assert.equal(response.body.products[0].name, "Black and Gray Athletic Cotton Socks - 6 Pairs");
});

test('AI: category-only query (sports)', async (t) => {
  const { request } = await setup(t);

  const response = await request('/api/ai/chat', {
    method: 'POST',
    body: { message: 'sports' },
  });
  assert.equal(response.status, 200);
  assert.ok(response.body.products.length > 0, 'Expected sports category matches');
  assert.ok(response.body.products.every((p) => p.keywords.includes('sports')), `All results should be sports, got: ${JSON.stringify(response.body.products.map((p) => ({ name: p.name, keywords: p.keywords })))}`);
});

test('AI: budget constraint excludes over-budget products', async (t) => {
  const { request } = await setup(t);

  // Add synthetic products with known prices, mirroring the integration test.
  await Product.create({
    name: 'Budget Running Shoes',
    image: 'images/budget-shoes.png',
    rating: { stars: 4.2, count: 18 },
    priceCents: 45000,
    keywords: ['running shoes', 'footwear'],
  });
  await Product.create({
    name: 'Premium Running Shoes',
    image: 'images/premium-shoes.png',
    rating: { stars: 4.8, count: 90 },
    priceCents: 125000,
    keywords: ['running shoes', 'footwear'],
  });

  const response = await request('/api/ai/chat', {
    method: 'POST',
    body: { message: 'running shoes under ₹500' },
  });
  assert.equal(response.status, 200);
  assert.ok(response.body.products.length > 0, 'Expected matches under ₹500');
  assert.ok(response.body.products.some((p) => p.name === 'Budget Running Shoes'), 'Budget shoe should be included');
  assert.ok(response.body.products.every((p) => p.priceCents <= 50000), `All products must be <= ₹500, got: ${JSON.stringify(response.body.products.map((p) => ({ name: p.name, priceCents: p.priceCents })))}`);
  assert.ok(!response.body.products.some((p) => p.name === 'Premium Running Shoes'), 'Premium shoe over budget must be excluded');
});

test('AI: color filtering (only black ones)', async (t) => {
  const { request } = await setup(t);

  const response = await request('/api/ai/chat', {
    method: 'POST',
    body: { message: 'only black ones' },
  });
  assert.equal(response.status, 200);
  assert.ok(response.body.products.length > 0, 'Expected black product matches');
  assert.ok(response.body.products.every((p) => p.name.toLowerCase().includes('black') || p.keywords.some((k) => k.toLowerCase().includes('black'))), `All results should be black, got: ${JSON.stringify(response.body.products.map((p) => p.name))}`);
});

test('AI: compare first two recommended products', async (t) => {
  const { request } = await setup(t);

  const firstResponse = await request('/api/ai/chat', {
    method: 'POST',
    body: { message: 'running shoes' },
  });
  assert.equal(firstResponse.status, 200);
  assert.ok(firstResponse.body.products.length >= 2, 'Need at least 2 products to compare');

  const productIds = firstResponse.body.products.map((p) => p.id);

  const compareResponse = await request('/api/ai/chat', {
    method: 'POST',
    body: {
      message: 'compare first two',
      history: [
        { role: 'user', content: 'running shoes' },
        { role: 'assistant', content: 'Here are some running shoes.', productIds },
      ],
    },
  });
  assert.equal(compareResponse.status, 200);
  assert.equal(compareResponse.body.products.length, 2, 'Compare should return exactly 2 products');
  assert.equal(compareResponse.body.products[0].id, productIds[0]);
  assert.equal(compareResponse.body.products[1].id, productIds[1]);
  assert.match(compareResponse.body.response, /comparison/i);
});

test('AI: most expensive products sorted by price descending', async (t) => {
  const { request } = await setup(t);

  const response = await request('/api/ai/chat', {
    method: 'POST',
    body: { message: 'most expensive running shoes' },
  });
  assert.equal(response.status, 200);
  assert.ok(response.body.products.length > 0, 'Expected most expensive matches');
  const prices = response.body.products.map((p) => p.priceCents);
  for (let i = 1; i < prices.length; i++) {
    assert.ok(prices[i - 1] >= prices[i], 'Most expensive products should be sorted descending by price');
  }
});

test('AI: show more without repeating previously recommended products', async (t) => {
  const { request } = await setup(t);

  const firstResponse = await request('/api/ai/chat', {
    method: 'POST',
    body: { message: 'running shoes' },
  });
  assert.equal(firstResponse.status, 200);
  assert.ok(firstResponse.body.products.length > 0);

  const firstIds = new Set(firstResponse.body.products.map((p) => p.id));

  const moreResponse = await request('/api/ai/chat', {
    method: 'POST',
    body: {
      message: 'show more',
      history: [
        { role: 'user', content: 'running shoes' },
        { role: 'assistant', content: 'Here are some running shoes.', productIds: firstResponse.body.products.map((p) => p.id) },
      ],
    },
  });
  assert.equal(moreResponse.status, 200);
  const moreIds = moreResponse.body.products.map((p) => p.id);
  moreIds.forEach((id) => {
    assert.ok(!firstIds.has(id), `Show more should not repeat product ${id}`);
  });
});

test('AI: cheaper alternatives follow-up', async (t) => {
  const { request } = await setup(t);

  // Add synthetic products with known prices.
  await Product.create({
    name: 'Budget Running Shoes',
    image: 'images/budget-shoes.png',
    rating: { stars: 4.2, count: 18 },
    priceCents: 45000,
    keywords: ['running shoes', 'footwear'],
  });
  await Product.create({
    name: 'Premium Running Shoes',
    image: 'images/premium-shoes.png',
    rating: { stars: 4.8, count: 90 },
    priceCents: 125000,
    keywords: ['running shoes', 'footwear'],
  });

  const firstResponse = await request('/api/ai/chat', {
    method: 'POST',
    body: { message: 'running shoes' },
  });
  assert.equal(firstResponse.status, 200);
  assert.ok(firstResponse.body.products.length > 0);

  // Tell the follow-up that only the expensive product was previously shown,
  // so the cheaper alternative can be found.
  const premiumProduct = firstResponse.body.products.find((p) => p.name === 'Premium Running Shoes');
  assert.ok(premiumProduct, 'Premium Running Shoes should be in the initial results');

  const cheaperResponse = await request('/api/ai/chat', {
    method: 'POST',
    body: {
      message: 'show cheaper ones',
      history: [
        { role: 'user', content: 'running shoes' },
        { role: 'assistant', content: 'Here are some running shoes.', productIds: [premiumProduct.id] },
      ],
    },
  });
  assert.equal(cheaperResponse.status, 200);
  assert.ok(cheaperResponse.body.products.length > 0, 'Expected cheaper alternatives');
  assert.ok(cheaperResponse.body.products.some((p) => p.name === 'Budget Running Shoes'), 'Budget shoe should be the cheaper alternative');
  assert.ok(cheaperResponse.body.products.every((p) => p.priceCents < premiumProduct.priceCents), `All cheaper products must be below ₹${premiumProduct.priceCents / 100}`);
});

test('AI: consecutive follow-up questions preserve context', async (t) => {
  const { request } = await setup(t);

  const firstResponse = await request('/api/ai/chat', {
    method: 'POST',
    body: { message: 'running shoes' },
  });
  assert.equal(firstResponse.status, 200);
  assert.ok(firstResponse.body.products.length > 0);

  const productIds = firstResponse.body.products.map((p) => p.id);

  const cheaperResponse = await request('/api/ai/chat', {
    method: 'POST',
    body: {
      message: 'show cheaper ones',
      history: [
        { role: 'user', content: 'running shoes' },
        { role: 'assistant', content: 'Here are some running shoes.', productIds },
      ],
    },
  });
  assert.equal(cheaperResponse.status, 200);

  const moreResponse = await request('/api/ai/chat', {
    method: 'POST',
    body: {
      message: 'show more',
      history: [
        { role: 'user', content: 'running shoes' },
        { role: 'assistant', content: 'Here are some running shoes.', productIds },
        { role: 'user', content: 'show cheaper ones' },
        { role: 'assistant', content: 'Here are cheaper options.', productIds: cheaperResponse.body.products.map((p) => p.id) },
      ],
    },
  });
  assert.equal(moreResponse.status, 200);
  const moreIds = moreResponse.body.products.map((p) => p.id);
  cheaperResponse.body.products.forEach((p) => {
    assert.ok(!moreIds.includes(p.id), 'Consecutive follow-up should not repeat products from the previous turn');
  });
});

test('AI: fresh conversation context does not leak previous queries', async (t) => {
  const { request } = await setup(t);

  const ballResponse = await request('/api/ai/chat', {
    method: 'POST',
    body: { message: 'ball' },
  });
  assert.equal(ballResponse.status, 200);
  assert.ok(ballResponse.body.products.some((p) => p.name.includes('Basketball')));

  const socksResponse = await request('/api/ai/chat', {
    method: 'POST',
    body: { message: 'socks' },
  });
  assert.equal(socksResponse.status, 200);
  assert.ok(socksResponse.body.products.some((p) => p.name.includes('Socks')));
  assert.ok(!socksResponse.body.products.some((p) => p.name.includes('Basketball')), 'Fresh query should not leak basketball context');
});

test('AI: provider failure degrades to catalog fallback', async (t) => {
  const { request } = await setup(t);

  const originalFetch = globalThis.fetch;
  process.env.AI_API_KEY = 'test-key';
  process.env.AI_MODEL = 'test-model';
  process.env.AI_API_BASE_URL = 'https://mock-ai.test/v1';
  globalThis.fetch = async (url, options) => {
    if (String(url).startsWith('https://mock-ai.test/')) throw new Error('mock provider offline');
    return originalFetch(url, options);
  };

  try {
    const response = await request('/api/ai/chat', {
      method: 'POST',
      body: { message: 'ball' },
    });
    assert.equal(response.status, 200);
    assert.ok(response.body.products.length > 0, 'Fallback should return products when provider is offline');
    assert.match(response.body.response, /temporarily unavailable|matched products directly/i);
  } finally {
    globalThis.fetch = originalFetch;
    process.env.AI_API_KEY = '';
    process.env.AI_MODEL = '';
    delete process.env.AI_API_BASE_URL;
  }
});

test('AI: empty catalog returns no matches', async (t) => {
  const { request } = await setup(t, { seedCatalog: false });

  const response = await request('/api/ai/chat', {
    method: 'POST',
    body: { message: 'ball' },
  });
  assert.equal(response.status, 200);
  assert.equal(response.body.products.length, 0, 'Empty catalog should return no products');
});

test('AI: greeting returns no products', async (t) => {
  const { request } = await setup(t);

  for (const greeting of ['Hi', 'hello ', 'hey!', 'good morning.', 'how are you?']) {
    const response = await request('/api/ai/chat', {
      method: 'POST',
      body: { message: greeting },
    });
    assert.equal(response.status, 200, `Greeting "${greeting}" should return 200`);
    assert.deepEqual(response.body.products, [], `Greeting "${greeting}" should return no products`);
    assert.match(response.body.response, /shopping for|help you find/i);
  }
});
