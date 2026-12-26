import { cookies } from 'next/headers';
import { cookieOptions, getSessionUser, sessionCookie } from '@/lib/session';
import { firebaseCookieOptions, firebaseSessionCookie } from '@/lib/firebase/cookies';
import { deleteAccount } from '@/lib/account';
export async function DELETE(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return Response.json({ error: 'Request not allowed.' }, { status: 403 });
  try {
    const user = await getSessionUser();
    if (!user) return Response.json({ error: 'Please sign in again.' }, { status: 401 });
    const body = await request.json().catch(() => null);
    if (!await deleteAccount(user, body)) return Response.json({ error: 'Password is incorrect.' }, { status: 403 });
  } catch (error) {
    console.error('Account deletion failed', error instanceof Error ? error.name : 'Unknown', error && typeof error === 'object' && 'code' in error ? error.code : 'no-code');
    return Response.json({ error: 'We couldn’t finish deleting your account. Please try again, signing in first if asked.' }, { status: 503 });
  }
  const jar = await cookies();
  jar.set(sessionCookie, '', { ...cookieOptions, maxAge: 0 });
  jar.set(firebaseSessionCookie, '', { ...firebaseCookieOptions(request), maxAge: 0 });
  return Response.json({ success: true });
}
