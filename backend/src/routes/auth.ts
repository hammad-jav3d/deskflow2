import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { config } from '../config';
import { execute, queryOne } from '../db/database';
import { AppError } from '../errors/AppError';
import {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  requireAuth,
  type Role,
} from '../middleware/auth';

const router = Router();

const registerSchema = z.object({
  companyName: z.string().trim().min(2, 'Company name must be at least 2 characters').max(80),
  name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

interface UserRow {
  id: string;
  tenant_id: string;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
  created_at: string;
  company_name: string;
  company_slug: string;
  company_plan: string;
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function signAccessToken(user: {
  id: string;
  tenantId: string;
  role: Role;
  email: string;
  name: string;
  companyName: string;
}): string {
  return jwt.sign(
    {
      sub: user.id,
      tenantId: user.tenantId,
      role: user.role,
      email: user.email,
      name: user.name,
      companyName: user.companyName,
    },
    config.jwtAccessSecret,
    { expiresIn: config.jwtAccessExpiresIn as jwt.SignOptions['expiresIn'] }
  );
}

function signRefreshToken(userId: string, tenantId: string): string {
  return jwt.sign(
    {
      sub: userId,
      tenantId,
      jti: crypto.randomUUID(),
    },
    config.jwtRefreshSecret,
    { expiresIn: config.jwtRefreshExpiresIn as jwt.SignOptions['expiresIn'] }
  );
}

function persistRefreshToken(userId: string, refreshToken: string): void {
  const id = `rt_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  execute(
    `INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    [id, userId, hashToken(refreshToken), expiresAt.toISOString(), now.toISOString()]
  );
}

function setAuthCookies(
  res: import('express').Response,
  accessToken: string,
  refreshToken: string
): void {
  const isProd = config.nodeEnv === 'production';
  res.cookie(ACCESS_COOKIE_NAME, accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: 15 * 60 * 1000,
  });
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return `${base || 'company'}-${crypto.randomUUID().slice(0, 4)}`;
}

router.post('/register', async (req, res, next) => {
  try {
    const parsed = registerSchema.parse(req.body);

    const existing = queryOne<{ id: string }>(
      'SELECT id FROM users WHERE email = ?',
      [parsed.email]
    );
    if (existing) {
      throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists.');
    }

    const now = new Date().toISOString();
    const tenantId = `ten_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
    const userId = `usr_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
    const slug = slugify(parsed.companyName);
    const passwordHash = await bcrypt.hash(parsed.password, 10);

    execute(
      `INSERT INTO tenants (id, name, slug, plan, created_at) VALUES (?, ?, ?, ?, ?)`,
      [tenantId, parsed.companyName, slug, 'free', now],
      false
    );

    execute(
      `INSERT INTO users (id, tenant_id, name, email, password_hash, role, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [userId, tenantId, parsed.name, parsed.email, passwordHash, 'admin', now]
    );

    const userPayload = {
      id: userId,
      tenantId,
      role: 'admin' as Role,
      email: parsed.email,
      name: parsed.name,
      companyName: parsed.companyName,
    };

    const accessToken = signAccessToken(userPayload);
    const refreshToken = signRefreshToken(userId, tenantId);
    persistRefreshToken(userId, refreshToken);
    setAuthCookies(res, accessToken, refreshToken);

    res.status(201).json({
      data: {
        user: userPayload,
        tenant: {
          id: tenantId,
          name: parsed.companyName,
          slug,
          plan: 'free',
        },
        accessToken,
        refreshToken,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.parse(req.body);

    const userRow = queryOne<UserRow>(
      `SELECT u.*, t.name as company_name, t.slug as company_slug, t.plan as company_plan
       FROM users u
       JOIN tenants t ON t.id = u.tenant_id
       WHERE u.email = ?`,
      [parsed.email]
    );

    if (!userRow) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    const valid = await bcrypt.compare(parsed.password, userRow.password_hash);
    if (!valid) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    const userPayload = {
      id: userRow.id,
      tenantId: userRow.tenant_id,
      role: userRow.role,
      email: userRow.email,
      name: userRow.name,
      companyName: userRow.company_name,
    };

    const accessToken = signAccessToken(userPayload);
    const refreshToken = signRefreshToken(userRow.id, userRow.tenant_id);
    persistRefreshToken(userRow.id, refreshToken);
    setAuthCookies(res, accessToken, refreshToken);

    res.json({
      data: {
        user: userPayload,
        tenant: {
          id: userRow.tenant_id,
          name: userRow.company_name,
          slug: userRow.company_slug,
          plan: userRow.company_plan,
        },
        accessToken,
        refreshToken,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/refresh', (req, res, next) => {
  try {
    const token: string | undefined =
      (req.body && typeof req.body.refreshToken === 'string' && req.body.refreshToken) ||
      req.cookies?.[REFRESH_COOKIE_NAME];

    if (!token) {
      throw new AppError(401, 'MISSING_REFRESH_TOKEN', 'Refresh token is required.');
    }

    let decoded: jwt.JwtPayload;
    try {
      decoded = jwt.verify(token, config.jwtRefreshSecret) as jwt.JwtPayload;
    } catch {
      throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token is invalid or expired.');
    }

    const tokenHash = hashToken(token);
    const stored = queryOne<{
      id: string;
      user_id: string;
      expires_at: string;
      revoked_at: string | null;
    }>('SELECT * FROM refresh_tokens WHERE token_hash = ?', [tokenHash]);

    if (
      !stored ||
      stored.revoked_at !== null ||
      new Date(stored.expires_at).getTime() <= Date.now()
    ) {
      throw new AppError(401, 'REVOKED_REFRESH_TOKEN', 'Refresh token has been revoked or expired.');
    }

    const userRow = queryOne<UserRow>(
      `SELECT u.*, t.name as company_name, t.slug as company_slug, t.plan as company_plan
       FROM users u
       JOIN tenants t ON t.id = u.tenant_id
       WHERE u.id = ?`,
      [decoded.sub as string]
    );

    if (!userRow) {
      throw new AppError(401, 'USER_NOT_FOUND', 'Account no longer exists.');
    }

    // Rotate refresh token
    execute(
      'UPDATE refresh_tokens SET revoked_at = ? WHERE id = ?',
      [new Date().toISOString(), stored.id],
      false
    );

    const userPayload = {
      id: userRow.id,
      tenantId: userRow.tenant_id,
      role: userRow.role,
      email: userRow.email,
      name: userRow.name,
      companyName: userRow.company_name,
    };

    const newAccessToken = signAccessToken(userPayload);
    const newRefreshToken = signRefreshToken(userRow.id, userRow.tenant_id);
    persistRefreshToken(userRow.id, newRefreshToken);
    setAuthCookies(res, newAccessToken, newRefreshToken);

    res.json({
      data: {
        user: userPayload,
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (req, res, next) => {
  try {
    const token: string | undefined =
      (req.body && typeof req.body.refreshToken === 'string' && req.body.refreshToken) ||
      req.cookies?.[REFRESH_COOKIE_NAME];

    if (token) {
      execute(
        'UPDATE refresh_tokens SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL',
        [new Date().toISOString(), hashToken(token)]
      );
    }

    res.clearCookie(ACCESS_COOKIE_NAME, { path: '/' });
    res.clearCookie(REFRESH_COOKIE_NAME, { path: '/' });
    res.json({ data: { loggedOut: true } });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ data: { user: req.user } });
});

export default router;
