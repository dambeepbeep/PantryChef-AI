export const firebaseSessionCookie = 'pantrychef_firebase_session';
export function firebaseCookieOptions(request: Request) {
  const url = new URL(request.url);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  return { httpOnly: true, sameSite: 'lax' as const, secure: url.protocol === 'https:' || !local, path: '/' };
}
