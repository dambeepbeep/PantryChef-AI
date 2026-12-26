import { getApp, getApps, initializeApp } from 'firebase/app';
import { requestDeletion } from '@/lib/request-deletion';
import { getAuth, inMemoryPersistence, setPersistence } from 'firebase/auth';
export async function browserAuth() {
  const config = { apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY, authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN, projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID, appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID };
  if (!config.apiKey || !config.projectId || !config.appId) throw new Error('Firebase browser configuration is missing.');
  const auth = getAuth(getApps().length ? getApp() : initializeApp(config));
  await setPersistence(auth, inMemoryPersistence);
  return auth;
}
export async function firebaseSignIn(mode: 'login' | 'register', values: Record<string, FormDataEntryValue>) {
  const { createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile, signOut } = await import('firebase/auth');
  const auth = await browserAuth();
  try {
    const email = String(values.email).trim().toLowerCase(); const password = String(values.password);
    const credential = mode === 'register' ? await createUserWithEmailAndPassword(auth, email, password) : await signInWithEmailAndPassword(auth, email, password);
    if (mode === 'register') await updateProfile(credential.user, { displayName: String(values.displayName).trim() });
    const csrfResponse = await fetch('/api/auth/csrf', { cache: 'no-store' });
    if (!csrfResponse.ok) throw new Error('session');
    const { csrfToken } = await csrfResponse.json();
    const response = await fetch('/api/auth/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: await credential.user.getIdToken(true), csrfToken }) });
    if (!response.ok) throw new Error('session');
  } finally { await signOut(auth); }
}
const errorCode = (error: unknown) => error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
/** Asks Firebase to email a reset link. An unknown email looks the same as a known one. */
export async function firebaseResetPassword(email: string) {
  const { sendPasswordResetEmail } = await import('firebase/auth');
  try { await sendPasswordResetEmail(await browserAuth(), email.trim().toLowerCase()); }
  catch (error) { if (errorCode(error) !== 'auth/user-not-found') throw error; }
}
/** Checks the password with Firebase, then asks our server to delete the account. Error messages are safe to show. */
export async function firebaseDeleteAccount(email: string, password: string) {
  const { signInWithEmailAndPassword, signOut } = await import('firebase/auth');
  const auth = await browserAuth();
  let idToken;
  try { idToken = await (await signInWithEmailAndPassword(auth, email, password)).user.getIdToken(); }
  catch (error) {
    const code = errorCode(error);
    if (['auth/invalid-credential', 'auth/wrong-password'].includes(code)) throw new Error('Password is incorrect.');
    if (code === 'auth/too-many-requests') throw new Error('Too many attempts. Please wait a while and try again.');
    throw new Error('Unable to check your password. Please try again.');
  }
  try { await requestDeletion({ idToken }); } finally { await signOut(auth); }
}
