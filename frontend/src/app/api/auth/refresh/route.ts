import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  REFRESH_COOKIE_NAME,
  clearAuthCookiesOnResponse,
  refreshWithBackend,
  setAuthCookiesOnResponse,
} from '@/lib/auth';

export async function POST() {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get(REFRESH_COOKIE_NAME)?.value;

  if (!refreshToken) {
    const res = NextResponse.json(
      { error: { code: 'MISSING_REFRESH_TOKEN', message: 'No refresh token cookie.' } },
      { status: 401 }
    );
    clearAuthCookiesOnResponse(res);
    return res;
  }

  const refreshed = await refreshWithBackend(refreshToken);
  if (!refreshed) {
    const res = NextResponse.json(
      { error: { code: 'INVALID_REFRESH_TOKEN', message: 'Session expired.' } },
      { status: 401 }
    );
    clearAuthCookiesOnResponse(res);
    return res;
  }

  const res = NextResponse.json({ data: { user: refreshed.user } }, { status: 200 });
  setAuthCookiesOnResponse(res, refreshed.accessToken, refreshed.refreshToken);
  return res;
}
