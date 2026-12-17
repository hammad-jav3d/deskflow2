import { jwtVerify } from 'jose';
import { cookies, headers } from 'next/headers';
import type { NextResponse } from 'next/server';
import type { ApiErrorShape, AuthUser, Role } from './types';

export const BACKEND_URL =
  process.env.BACKEND_URL || 'http://localhost:4000';

export const ACCESS_COOKIE_NAME = 'df_access_token';
export const REFRESH_COOKIE_NAME = 'df_refresh_token';
export const REFRESHED_HEADER_NAME = 'x-refreshed-access-token';

function getAccessSecret(): Uint8Array {
  const secret =
    process.env.JWT_ACCESS_SECRET ||
    'deskflow-dev-access-secret-key-min-32-chars';
  return new TextEncoder().encode(secret);
}

/**
 * Verifies a JWT access token using `jose` (works in both Node and Edge runtimes).
 */
export async function verifyAccessToken(
  token: string
): Promise<AuthUser | null> {
  try {
    const { payload } = await jwtVerify(token, getAccessSecret());
    if (
      typeof payload.sub !== 'string' ||
      typeof payload.tenantId !== 'string' ||
      typeof payload.role !== 'string' ||
      typeof payload.email !== 'string' ||
      typeof payload.name !== 'string' ||
      typeof payload.companyName !== 'string'
    ) {
      return null;
    }

    return {
      id: payload.sub,
      tenantId: payload.tenantId,
      role: payload.role as Role,
      email: payload.email,
      name: payload.name,
      companyName: payload.companyName,
    };
  } catch {
    return null;
  }
}

/**
 * Calls the backend /auth/refresh endpoint to rotate tokens.
 */
export async function refreshWithBackend(refreshToken: string): Promise<{
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
} | null> {
  try {
    const res = await fetch(`${BACKEND_URL}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
      cache: 'no-store',
    });

    if (!res.ok) return null;
    const json = (await res.json()) as {
      data?: { user: AuthUser; accessToken: string; refreshToken: string };
    };
    if (!json.data?.accessToken || !json.data?.refreshToken || !json.data?.user) {
      return null;
    }
    return json.data;
  } catch {
    return null;
  }
}

/**
 * Reads the verified user session on the server (from middleware-refreshed header or httpOnly cookie).
 */
export async function getServerSession(): Promise<{
  user: AuthUser;
  accessToken: string;
} | null> {
  const headerStore = await headers();
  const refreshedToken = headerStore.get(REFRESHED_HEADER_NAME);
  if (refreshedToken) {
    const user = await verifyAccessToken(refreshedToken);
    if (user) {
      return { user, accessToken: refreshedToken };
    }
  }

  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_COOKIE_NAME)?.value;
  if (accessToken) {
    const user = await verifyAccessToken(accessToken);
    if (user) {
      return { user, accessToken };
    }
  }

  const refreshToken = cookieStore.get(REFRESH_COOKIE_NAME)?.value;
  if (refreshToken) {
    const refreshed = await refreshWithBackend(refreshToken);
    if (refreshed) {
      return {
        user: refreshed.user,
        accessToken: refreshed.accessToken,
      };
    }
  }

  return null;
}

export function setAuthCookiesOnResponse(
  res: NextResponse,
  accessToken: string,
  refreshToken: string
): void {
  const isProd = process.env.NODE_ENV === 'production';
  res.cookies.set(ACCESS_COOKIE_NAME, accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: 15 * 60,
  });
  res.cookies.set(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  });
}

export function clearAuthCookiesOnResponse(res: NextResponse): void {
  res.cookies.set(ACCESS_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  res.cookies.set(REFRESH_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

export async function backendFetch<T>(
  path: string,
  init: RequestInit = {},
  accessToken?: string
): Promise<{
  ok: boolean;
  status: number;
  data?: T;
  error?: ApiErrorShape;
}> {
  const reqHeaders = new Headers(init.headers);
  if (!reqHeaders.has('Content-Type') && init.body) {
    reqHeaders.set('Content-Type', 'application/json');
  }
  if (accessToken) {
    reqHeaders.set('Authorization', `Bearer ${accessToken}`);
  }

  const res = await fetch(`${BACKEND_URL}/api/v1${path}`, {
    ...init,
    headers: reqHeaders,
    cache: 'no-store',
  });

  const json = (await res.json().catch(() => ({}))) as {
    data?: T;
    error?: ApiErrorShape;
  };

  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      error: json.error || {
        code: 'API_ERROR',
        message: `Request failed with status ${res.status}`,
      },
    };
  }

  return {
    ok: true,
    status: res.status,
    data: json.data,
  };
}
