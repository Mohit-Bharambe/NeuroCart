import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'neurocart-db-isolation-test-secret';

const [{ sequelize }, { Product }] = await Promise.all([
  import('../models/index.js'),
  import('../models/Product.js'),
]);

const DATABASE_PATH = 'database.sqlite';

function sha256File(filePath) {
  const bytes = readFileSync(filePath);
  return createHash('sha256').update(bytes).digest('hex');
}

test('Database isolation: npm test never modifies development database.sqlite', async (t) => {
  // Record the hash of the development database before any test operations.
  const hashBefore = sha256File(DATABASE_PATH);

  // Perform the same kind of operations the integration test suite performs:
  // sync with force, create records, close the connection.
  await sequelize.sync({ force: true });
  await Product.create({
    name: 'Isolation Test Product',
    image: 'images/isolation-test.png',
    rating: { stars: 4, count: 1 },
    priceCents: 1000,
    keywords: ['isolation', 'test'],
  });
  await Product.count();
  await sequelize.close();

  // Record the hash after test operations.
  const hashAfter = sha256File(DATABASE_PATH);

  assert.equal(
    hashAfter,
    hashBefore,
    `database.sqlite was modified during testing (before: ${hashBefore}, after: ${hashAfter}). Tests must use an isolated in-memory database and never write to the development database file.`
  );
});
