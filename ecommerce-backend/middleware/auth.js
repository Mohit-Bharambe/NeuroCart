import crypto from 'crypto';
import { promisify } from 'util';

const scrypt = promisify(crypto.scrypt);
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7;

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be configured in production');
  }
  return 'neurocart-development-only-secret-change-before-deploy';
}

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = await scrypt(password, salt, 64);
  return `scrypt:${salt}:${derivedKey.toString('hex')}`;
}

export async function verifyPassword(password, storedPassword) {
  if (typeof storedPassword !== 'string') return false;

  // One-time compatibility path for accounts created before password hashing.
  if (!storedPassword.startsWith('scrypt:')) {
    return password === storedPassword;
  }

  const [, salt, storedKey] = storedPassword.split(':');
  if (!salt || !storedKey) return false;

  const derivedKey = await scrypt(password, salt, 64);
  const expected = Buffer.from(storedKey, 'hex');
  return expected.length === derivedKey.length &&
    crypto.timingSafeEqual(expected, derivedKey);
}

export function signToken(userId) {
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({
    sub: userId,
    iat: now,
    exp: now + TOKEN_TTL_SECONDS
  })).toString('base64url');
  const unsignedToken = `${header}.${payload}`;
  const signature = crypto.createHmac('sha256', getJwtSecret())
    .update(unsignedToken)
    .digest('base64url');
  return `${unsignedToken}.${signature}`;
}

function verifyToken(token) {
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [header, payload, signature] = parts;
  const expectedSignature = crypto.createHmac('sha256', getJwtSecret())
    .update(`${header}.${payload}`)
    .digest();
  const actualSignature = Buffer.from(signature, 'base64url');

  if (actualSignature.length !== expectedSignature.length ||
      !crypto.timingSafeEqual(actualSignature, expectedSignature)) {
    return null;
  }

  try {
    const decodedHeader = JSON.parse(Buffer.from(header, 'base64url').toString());
    const decodedPayload = JSON.parse(Buffer.from(payload, 'base64url').toString());
    const now = Math.floor(Date.now() / 1000);
    if (decodedHeader.alg !== 'HS256' ||
        typeof decodedPayload.sub !== 'string' ||
        !decodedPayload.sub ||
        typeof decodedPayload.iat !== 'number' ||
        decodedPayload.iat > now + 60 ||
        typeof decodedPayload.exp !== 'number' ||
        decodedPayload.exp <= now ||
        decodedPayload.exp <= decodedPayload.iat ||
        decodedPayload.exp - decodedPayload.iat > TOKEN_TTL_SECONDS) {
      return null;
    }
    return decodedPayload;
  } catch {
    return null;
  }
}

export function requireAuth(req, res, next) {
  const authorization = req.headers.authorization || '';
  const [scheme, token] = authorization.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const payload = verifyToken(token);
    if (!payload) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
    req.user = { id: payload.sub };
    return next();
  } catch (error) {
    return next(error);
  }
}
