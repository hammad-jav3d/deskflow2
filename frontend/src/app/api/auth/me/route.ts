import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  refreshWithBackend,
  setAuthCookiesOnResponse,
  verifyAccessToken,
} from '@/lib/auth';

export async function GET() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_COOKIE_NAME)?.value;
  if (accessToken) {
    const user = await verifyAccessToken(accessToken);
    if (user) {
      return NextResponse.json({ data: { user } });
    }
  }

  const refreshToken = cookieStore.get(REFRESH_COOKIE_NAME)?.value;
  if (refreshToken) {
    const refreshed = await refreshWithBackend(refreshToken);
    if (refreshed) {
      const res = NextResponse.json({ data: { user: refreshed.user } });
      setAuthCookiesOnResponse(res, refreshed.accessToken, refreshed.refreshToken);
      return res;
    }
  }

  return NextResponse.json(
    { error: { code: 'UNAUTHORIZED', message: 'Not authenticated.' } },
    { status: 401 }
  );
}
