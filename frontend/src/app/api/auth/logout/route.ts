import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  BACKEND_URL,
  REFRESH_COOKIE_NAME,
  clearAuthCookiesOnResponse,
} from '@/lib/auth';

export async function POST() {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get(REFRESH_COOKIE_NAME)?.value;

  if (refreshToken) {
    await fetch(`${BACKEND_URL}/api/v1/auth/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    }).catch(() => {});
  }

  const res = NextResponse.json({ data: { loggedOut: true } }, { status: 200 });
  clearAuthCookiesOnResponse(res);
  return res;
}
