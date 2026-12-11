import test from 'node:test';
import assert from 'node:assert/strict';
import { getDatabaseMode } from '../models/index.js';

test('DATABASE_URL selects managed URL database mode', () => {
  assert.equal(getDatabaseMode({
    NODE_ENV: 'production',
    DATABASE_URL: 'postgresql://user:pass@host:5432/neurocart'
  }), 'url');
});

test('legacy RDS credentials remain supported', () => {
  assert.equal(getDatabaseMode({
    NODE_ENV: 'production',
    RDS_HOSTNAME: 'db.example.test',
    RDS_USERNAME: 'neurocart',
    RDS_PASSWORD: 'test-password'
  }), 'rds');
});

test('SQLite is limited to non-production environments', () => {
  assert.equal(getDatabaseMode({ NODE_ENV: 'test' }), 'sqlite');
  assert.equal(getDatabaseMode({ NODE_ENV: 'development' }), 'sqlite');
});

test('production refuses to silently fall back to ephemeral SQLite', () => {
  assert.throws(
    () => getDatabaseMode({ NODE_ENV: 'production' }),
    /DATABASE_URL.*must be configured in production/
  );
});
