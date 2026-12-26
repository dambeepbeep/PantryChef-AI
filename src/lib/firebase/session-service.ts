import 'server-only';
import { firebasePort } from './admin';
export type FirebaseProfile = { id: string; email: string; displayName: string; language: string; createdAt: string };
export type SessionPort = {
  projectId: string;
  verifyIdToken(token: string): Promise<{ uid: string; aud: string; auth_time: number }>;
  getUser(uid: string): Promise<{ uid: string; email?: string; displayName?: string; disabled?: boolean; emailVerified?: boolean }>;
  createSessionCookie(token: string, expiresIn: number): Promise<string>;
  verifySessionCookie(token: string): Promise<{ uid: string }>;
  readProfile(uid: string): Promise<FirebaseProfile | null>;
  ensureProfile(uid: string, profile: FirebaseProfile): Promise<void>;
};
export class InvalidSession extends Error {}
export async function exchangeSession(token: string, deps: SessionPort = firebasePort(), now = Math.floor(Date.now() / 1000)) {
  const decoded = await deps.verifyIdToken(token);
  if (!decoded.uid || decoded.aud !== deps.projectId || !Number.isFinite(decoded.auth_time) || now - decoded.auth_time > 300 || decoded.auth_time > now + 30) throw new InvalidSession('Please sign in again.');
  const user = await deps.getUser(decoded.uid);
  if (user.disabled || user.uid !== decoded.uid || !user.email) throw new InvalidSession('Please sign in again.');
  await deps.ensureProfile(decoded.uid, { id: decoded.uid, email: user.email, displayName: user.displayName || 'Cook', language: 'en', createdAt: new Date(now * 1000).toISOString() });
  return deps.createSessionCookie(token, 7 * 24 * 60 * 60 * 1000);
}
export async function readFirebaseSession(token: string, deps: SessionPort = firebasePort()) {
  try {
    const decoded = await deps.verifySessionCookie(token);
    const user = await deps.getUser(decoded.uid);
    if (user.disabled) return null;
    const profile = await deps.readProfile(decoded.uid);
    // Read from the live account, so opening the emailed link takes effect without signing in again.
    return profile && { ...profile, emailVerified: user.emailVerified === true };
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? error.code : '';
    if (['auth/session-cookie-expired', 'auth/session-cookie-revoked', 'auth/argument-error', 'auth/invalid-session-cookie', 'auth/user-not-found', 'auth/user-disabled'].includes(String(code))) return null;
    throw new Error('Sign-in service is temporarily unavailable. Please try again.');
  }
}
