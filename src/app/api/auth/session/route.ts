import { cookies } from 'next/headers';
import { timingSafeEqual } from 'node:crypto';
import { exchangeSession, InvalidSession } from '@/lib/firebase/session-service';
import { firebaseCookieOptions, firebaseSessionCookie } from '@/lib/firebase/cookies';

export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return Response.json({ error: 'Request not allowed.' }, { status: 403 });
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: 'Invalid request.' }, { status: 400 }); }
  const jar = await cookies(); const expected = jar.get('pantrychef_csrf')?.value;
  if (typeof body?.csrfToken !== 'string' || typeof body.idToken !== 'string' || body.idToken.length > 20000 || !expected || Buffer.byteLength(body.csrfToken) !== Buffer.byteLength(expected) || !timingSafeEqual(Buffer.from(body.csrfToken), Buffer.from(expected))) return Response.json({ error: 'Please retry sign-in.' }, { status: 403 });
  try {
    const token = await exchangeSession(body.idToken);
    jar.set(firebaseSessionCookie, token, { ...firebaseCookieOptions(request), maxAge: 7 * 24 * 60 * 60 });
    jar.set('pantrychef_csrf', '', { ...firebaseCookieOptions(request), maxAge: 0 });
    return Response.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
    console.error('Firebase session exchange failed', {
      code: code || 'unknown',
      name: error instanceof Error ? error.name : typeof error,
      message: error instanceof Error ? error.message : 'Non-Error failure',
    });
    const invalid = error instanceof InvalidSession || ['auth/id-token-expired', 'auth/id-token-revoked', 'auth/invalid-id-token', 'auth/argument-error'].includes(code);
    return Response.json({ error: invalid ? 'Please sign in again.' : 'Sign-in service is unavailable. Please try signing in again.' }, { status: invalid ? 401 : 503 });
  }
}
