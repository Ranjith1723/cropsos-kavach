import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import type { PublicUser, User, UserRole } from './types.js';

// This single-process deployment may recreate its database on restart.
// Bind sessions to the running instance so reused row IDs cannot inherit access.
const TOKEN_SECRET = crypto.createHmac('sha256', process.env.JWT_SECRET || crypto.randomBytes(32))
  .update(crypto.randomBytes(32)).digest();

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function signToken(userId: number, role: UserRole = 'volunteer', isDemo: boolean = false): string {
  const payload = Buffer.from(
    JSON.stringify({ sub: userId, role, isDemo, iat: Date.now(), session: crypto.randomUUID() }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyToken(token: string): { sub: number; role: UserRole; isDemo: boolean } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (Number.isFinite(parsed.iat) && parsed.iat <= Date.now() && Date.now() - parsed.iat < 86400000 && typeof parsed.sub === 'number') {
      return { sub: parsed.sub, role: parsed.role || 'volunteer', isDemo: Boolean(parsed.isDemo) };
    }
    return null;
  } catch {
    return null;
  }
}

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    district: user.district,
    village: user.village,
    preferred_language: user.preferred_language || 'te',
    consent_given: user.consent_given ?? 1,
    is_demo: user.is_demo ?? 0,
    created_at: user.created_at,
  };
}

export interface AuthedRequest extends Request {
  userId?: number;
  userRole?: UserRole;
  isDemo?: boolean;
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing or invalid Authorization header' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const verified = verifyToken(token);
  if (!verified) {
    res.status(401).json({ error: 'Invalid or expired token' });
    return;
  }
  req.userId = verified.sub;
  req.userRole = verified.role;
  req.isDemo = verified.isDemo;
  next();
}

export function createRateLimiter(maxRequests: number, windowMs: number) {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = req.ip || 'global';
    const now = Date.now();
    const entry = buckets.get(key);
    if (!entry || now > entry.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (entry.count >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please try again shortly.' });
      return;
    }
    entry.count += 1;
    next();
  };
}
