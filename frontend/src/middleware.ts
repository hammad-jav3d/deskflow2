import { NextResponse, type NextRequest } from 'next/server';
import {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  REFRESHED_HEADER_NAME,
  clearAuthCookiesOnResponse,
  refreshWithBackend,
  setAuthCookiesOnResponse,
  verifyAccessToken,
} from './lib/auth';

const PROTECTED_PREFIXES = ['/dashboard', '/tickets', '/admin'];
const AUTH_PAGES = ['/login', '/register'];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  const isAuthPage = AUTH_PAGES.includes(pathname);
  const isAdminRoute =
    pathname === '/admin' || pathname.startsWith('/admin/');

  const accessToken = req.cookies.get(ACCESS_COOKIE_NAME)?.value;
  const refreshToken = req.cookies.get(REFRESH_COOKIE_NAME)?.value;

  let user = accessToken ? await verifyAccessToken(accessToken) : null;
  let refreshedTokens: { accessToken: string; refreshToken: string } | null = null;

  if (!user && refreshToken) {
    const refreshed = await refreshWithBackend(refreshToken);
    if (refreshed) {
      user = refreshed.user;
      refreshedTokens = {
        accessToken: refreshed.accessToken,
        refreshToken: refreshed.refreshToken,
      };
    }
  }

  if (isProtected && !user) {
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('from', pathname);
    const res = NextResponse.redirect(loginUrl);
    if (accessToken || refreshToken) {
      clearAuthCookiesOnResponse(res);
    }
    return res;
  }

  if (isAuthPage && user) {
    const res = NextResponse.redirect(new URL('/dashboard', req.url));
    if (refreshedTokens) {
      setAuthCookiesOnResponse(
        res,
        refreshedTokens.accessToken,
        refreshedTokens.refreshToken
      );
    }
    return res;
  }

  if (isAdminRoute && user && user.role !== 'admin') {
    const res = NextResponse.rewrite(new URL('/forbidden', req.url), {
      status: 403,
    });
    if (refreshedTokens) {
      setAuthCookiesOnResponse(
        res,
        refreshedTokens.accessToken,
        refreshedTokens.refreshToken
      );
    }
    return res;
  }

  const requestHeaders = new Headers(req.headers);
  if (refreshedTokens) {
    requestHeaders.set(REFRESHED_HEADER_NAME, refreshedTokens.accessToken);
  }

  const res = NextResponse.next({
    request: { headers: requestHeaders },
  });

  if (refreshedTokens) {
    setAuthCookiesOnResponse(
      res,
      refreshedTokens.accessToken,
      refreshedTokens.refreshToken
    );
  }

  return res;
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/tickets/:path*',
    '/admin/:path*',
    '/login',
    '/register',
  ],
};
