import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { AppError } from '../errors/AppError';

export type Role = 'admin' | 'agent' | 'customer';

export interface AuthUser {
  id: string;
  tenantId: string;
  role: Role;
  email: string;
  name: string;
  companyName: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export const ACCESS_COOKIE_NAME = 'df_access_token';
export const REFRESH_COOKIE_NAME = 'df_refresh_token';

/**
 * Extracts and verifies the JWT access token from the Authorization header or httpOnly cookie.
 */
export function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  let token: string | undefined;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice('Bearer '.length).trim();
  } else if (req.cookies && req.cookies[ACCESS_COOKIE_NAME]) {
    token = req.cookies[ACCESS_COOKIE_NAME];
  }

  if (!token) {
    next(new AppError(401, 'UNAUTHORIZED', 'Authentication token is required.'));
    return;
  }

  try {
    const payload = jwt.verify(token, config.jwtAccessSecret) as jwt.JwtPayload & {
      sub: string;
      tenantId: string;
      role: Role;
      email: string;
      name: string;
      companyName: string;
    };

    req.user = {
      id: payload.sub,
      tenantId: payload.tenantId,
      role: payload.role,
      email: payload.email,
      name: payload.name,
      companyName: payload.companyName,
    };
    next();
  } catch {
    next(new AppError(401, 'INVALID_TOKEN', 'Access token is invalid or expired.'));
  }
}

/**
 * Restricts route access to users matching one of the permitted roles.
 */
export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, 'UNAUTHORIZED', 'Authentication is required.'));
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(
        new AppError(
          403,
          'FORBIDDEN',
          'You do not have permission to perform this action.'
        )
      );
      return;
    }
    next();
  };
}
