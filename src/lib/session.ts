import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { signSession, verifySession } from './session-token';
import { usingFirebase } from './backend';
import { firebaseSessionCookie } from './firebase/cookies';
export const sessionCookie = 'pantrychef_session';
export const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/' };
export async function createSession(userId: number) {
  const token = await signSession(userId, process.env.SESSION_SECRET ?? '');
  (await cookies()).set(sessionCookie, token, { ...cookieOptions, maxAge: 60 * 60 * 24 * 7 });
}
export async function getSessionUser() {
  if (usingFirebase()) {
    const token = (await cookies()).get(firebaseSessionCookie)?.value;
    if (!token) return null;
    const { readFirebaseSession } = await import('./firebase/session-service');
    return readFirebaseSession(token);
  }
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return null;
  const id = await verifySession(token, process.env.SESSION_SECRET ?? '');
  if (id === null) return null;
  const user = await prisma.user.findUnique({ where: { id }, select: { id: true, email: true, displayName: true, language: true } });
  // The local SQLite fallback cannot send email, so it does not ask for confirmation.
  return user && { ...user, emailVerified: true };
}
export async function requireUser() {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  return user;
}
