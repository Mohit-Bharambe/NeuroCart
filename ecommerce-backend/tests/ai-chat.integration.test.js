import test from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'neurocart-ai-test-secret';
process.env.AI_API_KEY = '';
process.env.AI_MODEL = '';

const [{ default: app }, { sequelize }, { Product }] = await Promise.all([
  import('../server.js'),
  import('../models/index.js'),
  import('../models/Product.js')
]);

test('AI chat applies catalog matching, constraints, context and provider fallback safely', async (t) => {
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
  const chat = async (message, history = []) => {
    const response = await fetch(`${baseUrl}/api/ai/chat`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ message, history })
    });
    return { status: response.status, body: await response.json() };
  };
  const addProduct = (id, name, price, keywords) => Product.create({
    id,
    name,
    image: `images/${id}.jpg`,
    rating: { stars: 4.5, count: 12 },
    priceCents: price * 100,
    keywords
  });

  await addProduct('basketball', 'Intermediate Basketball', 200, ['sports', 'basketballs']);
  await addProduct('ballet', "Women's Ballet Flat", 210, ['shoes', 'footwear', 'womens']);
  await addProduct('mens-running-shoe', "Men's Running Shoes", 100, ['running shoes', 'footwear', 'mens']);
  await addProduct('womens-running-shoe', "Women's Running Shoes", 110, ['running shoes', 'footwear', 'womens']);
  await addProduct('sock-product', 'Athletic Cotton Socks', 80, ['socks', 'apparel']);
  await addProduct('kitchen-product', 'Ceramic Bowl Set', 300, ['kitchen', 'cookware']);
  await addProduct('mens-black-shoe', "Men's Black Lightweight Running Shoe", 150, ['trail running shoes', 'footwear', 'mens']);
  await addProduct('mens-white-shoe', "Men's White Lightweight Running Shoe", 160, ['trail running shoes', 'footwear', 'mens']);
  for (let index = 1; index <= 4; index += 1) {
    await addProduct(`trail-pro-${index}`, `Trail Running Shoes Pro ${index}`, 300 + index * 50, ['running shoes', 'footwear']);
  }

  const ball = await chat('Ball');
  assert.equal(ball.status, 200);
  assert.deepEqual(ball.body.products.map(({ id }) => id), ['basketball']);

  const men = await chat('Men');
  assert.ok(men.body.products.length > 0);
  assert.ok(men.body.products.every(({ name }) => /\bmen\b/i.test(name)));
  assert.ok(men.body.products.every(({ name }) => !/women/i.test(name)));

  assert.deepEqual((await chat('sock')).body.products.map(({ id }) => id), ['sock-product']);
  assert.deepEqual((await chat('socks')).body.products.map(({ id }) => id), ['sock-product']);
  assert.deepEqual((await chat('kitchen')).body.products.map(({ id }) => id), ['kitchen-product']);

  const budget = await chat('trail running shoes under ₹200');
  assert.ok(budget.body.products.length > 0);
  assert.ok(budget.body.products.every(({ priceCents }) => priceCents <= 20000));

  const black = await chat('black trail running shoes');
  assert.ok(black.body.products.length > 0);
  assert.ok(black.body.products.every(({ name }) => /black/i.test(name)));

  const firstPage = await chat('trail running shoes');
  const initialIds = firstPage.body.products.map(({ id }) => id);
  const historyBeforeMore = [
    { role: 'user', content: 'trail running shoes' },
    { role: 'assistant', content: firstPage.body.response, productIds: initialIds },
    { role: 'user', content: 'show more' }
  ];
  const more = await chat('show more', historyBeforeMore);
  assert.ok(more.body.products.length > 0);
  assert.ok(more.body.products.every(({ id }) => !initialIds.includes(id)));

  const cheaperHistory = [
    { role: 'user', content: 'trail running shoes' },
    { role: 'assistant', content: firstPage.body.response, productIds: initialIds },
    { role: 'user', content: 'show cheaper ones' }
  ];
  const cheaper = await chat('show cheaper ones', cheaperHistory);
  const initialFloor = Math.min(...firstPage.body.products.map(({ price }) => price));
  assert.ok(cheaper.body.products.length > 0);
  assert.ok(cheaper.body.products.every(({ price }) => price < initialFloor));

  const expensiveHistory = [
    ...cheaperHistory,
    { role: 'assistant', content: cheaper.body.response, productIds: cheaper.body.products.map(({ id }) => id) },
    { role: 'user', content: 'show more expensive ones' }
  ];
  const expensive = await chat('show more expensive ones', expensiveHistory);
  const cheaperCeiling = Math.max(...cheaper.body.products.map(({ price }) => price));
  assert.ok(expensive.body.products.length > 0);
  assert.ok(expensive.body.products.every(({ price }) => price > cheaperCeiling));

  const blackFollowupHistory = [
    { role: 'user', content: 'trail running shoes' },
    { role: 'assistant', content: firstPage.body.response, productIds: initialIds },
    { role: 'user', content: 'only black ones' }
  ];
  const blackFollowup = await chat('only black ones', blackFollowupHistory);
  assert.deepEqual(blackFollowup.body.products.map(({ id }) => id), ['mens-black-shoe']);

  const freshChat = await chat('show cheaper ones');
  assert.deepEqual(freshChat.body.products, []);

  const originalFetch = globalThis.fetch;
  process.env.AI_API_KEY = 'test-key';
  process.env.AI_MODEL = 'test-model';
  process.env.AI_API_BASE_URL = 'https://mock-ai.test/v1';
  globalThis.fetch = async (url, options) => {
    if (String(url).startsWith('https://mock-ai.test/')) throw new Error('mock provider offline');
    return originalFetch(url, options);
  };
  try {
    const providerFailure = await chat('Basketball');
    assert.equal(providerFailure.status, 200);
    assert.deepEqual(providerFailure.body.products.map(({ id }) => id), ['basketball']);
    assert.match(providerFailure.body.response, /temporarily unavailable/i);
  } finally {
    globalThis.fetch = originalFetch;
    process.env.AI_API_KEY = '';
    process.env.AI_MODEL = '';
    delete process.env.AI_API_BASE_URL;
  }

  await Product.destroy({ where: {} });
  const emptyCatalog = await chat('socks');
  assert.equal(emptyCatalog.status, 200);
  assert.deepEqual(emptyCatalog.body.products, []);
});
