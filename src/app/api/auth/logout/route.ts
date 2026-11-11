import { cookies } from 'next/headers';
import { cookieOptions, sessionCookie } from '@/lib/session';
import { firebaseSessionCookie, firebaseCookieOptions } from '@/lib/firebase/cookies';
export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return Response.json({ error: 'Request not allowed.' }, { status: 403 });
  (await cookies()).set(sessionCookie, '', { ...cookieOptions, maxAge: 0 });
  (await cookies()).set(firebaseSessionCookie, '', { ...firebaseCookieOptions(request), maxAge: 0 });
  return Response.json({ success: true });
}
