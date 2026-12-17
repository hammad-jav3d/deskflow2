import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import {
  ACCESS_COOKIE_NAME,
  BACKEND_URL,
  REFRESH_COOKIE_NAME,
  clearAuthCookiesOnResponse,
  refreshWithBackend,
  setAuthCookiesOnResponse,
  verifyAccessToken,
} from '@/lib/auth';

async function handleProxy(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const targetPath = path.join('/');
  const search = req.nextUrl.search || '';
  const targetUrl = `${BACKEND_URL}/api/v1/${targetPath}${search}`;

  const cookieStore = await cookies();
  let accessToken = cookieStore.get(ACCESS_COOKIE_NAME)?.value;
  const refreshToken = cookieStore.get(REFRESH_COOKIE_NAME)?.value;
  let rotated: { accessToken: string; refreshToken: string } | null = null;

  if (!accessToken || !(await verifyAccessToken(accessToken))) {
    if (refreshToken) {
      const refreshed = await refreshWithBackend(refreshToken);
      if (refreshed) {
        accessToken = refreshed.accessToken;
        rotated = {
          accessToken: refreshed.accessToken,
          refreshToken: refreshed.refreshToken,
        };
      } else {
        accessToken = undefined;
      }
    } else {
      accessToken = undefined;
    }
  }

  if (!accessToken) {
    const unauth = NextResponse.json(
      { error: { code: 'UNAUTHORIZED', message: 'Authentication required.' } },
      { status: 401 }
    );
    clearAuthCookiesOnResponse(unauth);
    return unauth;
  }

  const bodyText =
    req.method === 'GET' || req.method === 'HEAD' ? undefined : await req.text();

  const forward = async (token: string) =>
    fetch(targetUrl, {
      method: req.method,
      headers: {
        ...(bodyText ? { 'Content-Type': 'application/json' } : {}),
        Authorization: `Bearer ${token}`,
      },
      body: bodyText,
      cache: 'no-store',
    });

  let backendRes = await forward(accessToken);

  if (backendRes.status === 401 && refreshToken && !rotated) {
    const refreshed = await refreshWithBackend(refreshToken);
    if (refreshed) {
      rotated = {
        accessToken: refreshed.accessToken,
        refreshToken: refreshed.refreshToken,
      };
      backendRes = await forward(refreshed.accessToken);
    }
  }

  const data = await backendRes.json().catch(() => ({}));
  const res = NextResponse.json(data, { status: backendRes.status });

  if (rotated) {
    setAuthCookiesOnResponse(res, rotated.accessToken, rotated.refreshToken);
  }

  return res;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return handleProxy(req, context);
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return handleProxy(req, context);
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return handleProxy(req, context);
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return handleProxy(req, context);
}
