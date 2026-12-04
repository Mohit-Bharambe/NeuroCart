import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hashPassword,
  verifyPassword,
  signToken,
  requireAuth
} from '../middleware/auth.js';

process.env.JWT_SECRET = 'neurocart-test-secret';

test('password hashes are salted and do not contain the original password', async () => {
  const password = 'Correct-Horse-42!';
  const firstHash = await hashPassword(password);
  const secondHash = await hashPassword(password);

  assert.notEqual(firstHash, password);
  assert.notEqual(firstHash, secondHash);
  assert.equal(await verifyPassword(password, firstHash), true);
  assert.equal(await verifyPassword('wrong-password', firstHash), false);
});

test('legacy plaintext passwords remain verifiable for one-time migration', async () => {
  assert.equal(await verifyPassword('legacy-password', 'legacy-password'), true);
  assert.equal(await verifyPassword('incorrect', 'legacy-password'), false);
});

test('authentication middleware accepts a valid signed token', () => {
  const token = signToken('user-123');
  const req = { headers: { authorization: 'Bearer ' + token } };
  const res = { status() { throw new Error('Unexpected auth failure'); }, json() {} };
  let nextCalled = false;

  requireAuth(req, res, () => { nextCalled = true; });

  assert.equal(nextCalled, true);
  assert.deepEqual(req.user, { id: 'user-123' });
});

test('authentication middleware rejects a tampered token', () => {
  const token = signToken('user-123');
  const tokenParts = token.split('.');
  const lastChar = tokenParts[2].slice(-1);
  tokenParts[2] = tokenParts[2].slice(0, -1) + (lastChar === 'A' ? 'B' : 'A');
  const tamperedToken = tokenParts.join('.');
  const req = { headers: { authorization: 'Bearer ' + tamperedToken } };
  let statusCode;
  let responseBody;
  const res = {
    status(code) { statusCode = code; return this; },
    json(body) { responseBody = body; return this; }
  };

  requireAuth(req, res, () => {
    throw new Error('Tampered token must not be accepted');
  });

  assert.equal(statusCode, 401);
  assert.match(responseBody.error, /token/i);
});
