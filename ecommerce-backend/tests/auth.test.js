import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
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
  const firstChar = tokenParts[2][0];
  tokenParts[2] = (firstChar === 'A' ? 'B' : 'A') + tokenParts[2].slice(1);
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

test('authentication middleware rejects tokens with invalid issue times or excessive lifetimes', () => {
  const createToken = (payload) => {
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const unsigned = `${header}.${body}`;
    const signature = crypto.createHmac('sha256', process.env.JWT_SECRET)
      .update(unsigned).digest('base64url');
    return `${unsigned}.${signature}`;
  };
  const now = Math.floor(Date.now() / 1000);
  const invalidTokens = [
    createToken({ sub: 'user-123', iat: now + 120, exp: now + 300 }),
    createToken({ sub: 'user-123', iat: now, exp: now + 60 * 60 * 24 * 8 }),
    createToken({ sub: 'user-123', iat: now, exp: now })
  ];

  for (const token of invalidTokens) {
    let statusCode;
    const response = {
      status(code) { statusCode = code; return this; },
      json() {}
    };
    requireAuth({ headers: { authorization: `Bearer ${token}` } }, response, () => {
      throw new Error('Invalid token claims must not be accepted');
    });
    assert.equal(statusCode, 401);
  }
});
