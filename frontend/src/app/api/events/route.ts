import { cookies } from 'next/headers';
import {
  ACCESS_COOKIE_NAME,
  BACKEND_URL,
  REFRESH_COOKIE_NAME,
  refreshWithBackend,
  verifyAccessToken,
} from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const cookieStore = await cookies();
  let accessToken = cookieStore.get(ACCESS_COOKIE_NAME)?.value;
  const refreshToken = cookieStore.get(REFRESH_COOKIE_NAME)?.value;

  if (!accessToken || !(await verifyAccessToken(accessToken))) {
    if (refreshToken) {
      const refreshed = await refreshWithBackend(refreshToken);
      accessToken = refreshed?.accessToken;
    } else {
      accessToken = undefined;
    }
  }

  if (!accessToken) {
    return new Response('Unauthorized', { status: 401 });
  }

  const upstream = await fetch(`${BACKEND_URL}/api/v1/events`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'text/event-stream',
    },
    signal: req.signal,
    cache: 'no-store',
  });

  if (!upstream.ok || !upstream.body) {
    return new Response('Failed to connect to event stream', {
      status: upstream.status || 502,
    });
  }

  return new Response(upstream.body, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
