import test from 'node:test';
import assert from 'node:assert/strict';
import { recommendFromCatalog, searchCatalog } from '../../shared/catalogMatching.js';

const product = (id, name, price, keywords = [], category = '') => ({
  id,
  name,
  priceCents: price * 100,
  price,
  keywords,
  category
});

const catalog = [
  product('ball', 'Intermediate Basketball', 20, ['sports', 'basketballs']),
  product('ballet', "Women's Ballet Flat", 21, ['shoes', 'footwear', 'womens']),
  product('men', "Men's Running Shoes", 100, ['running shoes', 'footwear', 'mens']),
  product('women', "Women's Running Shoes", 110, ['running shoes', 'footwear', 'womens']),
  product('sock', 'Cotton Sock Pack', 10, ['socks', 'apparel']),
  product('kitchen', 'Ceramic Cooking Bowl', 30, ['kitchen', 'cookware']),
  product('black-shoe', 'Black Lightweight Running Shoe', 150, ['trail running shoes', 'footwear']),
  product('white-shoe', 'White Lightweight Running Shoe', 160, ['trail running shoes', 'footwear']),
  product('trail-1', 'Trail Running Shoes Pro 1', 300, ['running shoes', 'footwear']),
  product('trail-2', 'Trail Running Shoes Pro 2', 350, ['running shoes', 'footwear']),
  product('trail-3', 'Trail Running Shoes Pro 3', 400, ['running shoes', 'footwear']),
  product('trail-4', 'Trail Running Shoes Pro 4', 450, ['running shoes', 'footwear'])
];

test('Ball matches basketball without matching ballet; gender tokens do not cross-match', () => {
  assert.deepEqual(recommendFromCatalog(catalog, 'Ball').products.map(({ id }) => id), ['ball']);
  assert.deepEqual(recommendFromCatalog(catalog, 'Men').products.map(({ id }) => id), ['men']);
  assert.ok(recommendFromCatalog(catalog, 'Women').products.every(({ name }) => /women/i.test(name)));
});

test('storefront search avoids substring false positives and handles singular/plural queries', () => {
  assert.deepEqual(searchCatalog(catalog, 'Ball').map(({ id }) => id), ['ball']);
  assert.deepEqual(searchCatalog(catalog, 'Men').map(({ id }) => id), ['men']);
  assert.deepEqual(searchCatalog(catalog, 'sock').map(({ id }) => id), ['sock']);
  assert.deepEqual(searchCatalog(catalog, 'socks').map(({ id }) => id), ['sock']);
});

test('singular and plural terms match the same product and category-only queries work', () => {
  assert.deepEqual(recommendFromCatalog(catalog, 'sock').products.map(({ id }) => id), ['sock']);
  assert.deepEqual(recommendFromCatalog(catalog, 'socks').products.map(({ id }) => id), ['sock']);
  assert.deepEqual(recommendFromCatalog(catalog, 'kitchen').products.map(({ id }) => id), ['kitchen']);
});

test('budget and color constraints are applied as filters', () => {
  const underBudget = recommendFromCatalog(catalog, 'running shoes under ₹120');
  assert.ok(underBudget.products.length > 0);
  assert.ok(underBudget.products.every(({ price }) => price <= 120));

  const blackShoes = recommendFromCatalog(catalog, 'black trail running shoes');
  assert.ok(blackShoes.products.length > 0);
  assert.ok(blackShoes.products.every(({ name }) => /black/i.test(name)));
});

test('show more excludes every product already recommended in the conversation', () => {
  const first = recommendFromCatalog(catalog, 'trail running shoes');
  const history = [
    { role: 'user', content: 'trail running shoes' },
    { role: 'assistant', content: 'Matches', productIds: first.products.map(({ id }) => id) },
    { role: 'user', content: 'show more' }
  ];
  const more = recommendFromCatalog(catalog, 'show more', { history });
  assert.ok(more.products.length > 0);
  assert.ok(more.products.every(({ id }) => !first.products.some((item) => item.id === id)));
});

test('cheaper and more expensive follow-ups compare against the previous shown prices', () => {
  const initial = recommendFromCatalog(catalog, 'trail running shoes');
  const initialHistory = [
    { role: 'user', content: 'trail running shoes' },
    { role: 'assistant', content: 'Matches', productIds: initial.products.map(({ id }) => id) },
    { role: 'user', content: 'show cheaper ones' }
  ];
  const cheaper = recommendFromCatalog(catalog, 'show cheaper ones', { history: initialHistory });
  const initialFloor = Math.min(...initial.products.map(({ price }) => price));
  assert.ok(cheaper.products.length > 0);
  assert.ok(cheaper.products.every(({ price }) => price < initialFloor));

  const cheaperHistory = [...initialHistory, {
    role: 'assistant', content: 'Cheaper', productIds: cheaper.products.map(({ id }) => id)
  }, { role: 'user', content: 'show more expensive ones' }];
  const moreExpensive = recommendFromCatalog(catalog, 'show more expensive ones', { history: cheaperHistory });
  const cheaperCeiling = Math.max(...cheaper.products.map(({ price }) => price));
  assert.ok(moreExpensive.products.length > 0);
  assert.ok(moreExpensive.products.every(({ price }) => price > cheaperCeiling));
});

test('color-only follow-ups retain the prior product query; a fresh chat has no old context', () => {
  const history = [
    { role: 'user', content: 'trail running shoes' },
    { role: 'assistant', content: 'Matches', productIds: ['trail-1', 'trail-2'] },
    { role: 'user', content: 'only black ones' }
  ];
  const filtered = recommendFromCatalog(catalog, 'only black ones', { history });
  assert.ok(filtered.products.length > 0);
  assert.ok(filtered.products.every(({ name }) => /black/i.test(name)));

  const fresh = recommendFromCatalog(catalog, 'show cheaper ones', { history: [] });
  assert.deepEqual(fresh.products, []);
});

test('empty catalogs and stale recommendation IDs return no products safely', () => {
  assert.deepEqual(recommendFromCatalog([], 'socks').products, []);
  const stale = recommendFromCatalog(catalog, 'show more', {
    history: [
      { role: 'user', content: 'socks' },
      { role: 'assistant', content: 'old response', productIds: ['deleted-product'] }
    ]
  });
  assert.deepEqual(stale.products.map(({ id }) => id), ['sock']);
});
