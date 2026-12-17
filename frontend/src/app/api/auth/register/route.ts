import { NextResponse } from 'next/server';
import { BACKEND_URL, setAuthCookiesOnResponse } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const backendRes = await fetch(`${BACKEND_URL}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const json = await backendRes.json().catch(() => ({}));
    if (!backendRes.ok) {
      return NextResponse.json(json, { status: backendRes.status });
    }

    const { user, tenant, accessToken, refreshToken } = json.data;
    const res = NextResponse.json({ data: { user, tenant } }, { status: 201 });
    setAuthCookiesOnResponse(res, accessToken, refreshToken);
    return res;
  } catch {
    return NextResponse.json(
      { error: { code: 'PROXY_ERROR', message: 'Unable to reach registration service.' } },
      { status: 502 }
    );
  }
}
