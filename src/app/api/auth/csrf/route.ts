import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { firebaseCookieOptions } from '@/lib/firebase/cookies';
export async function GET(request: Request) {
  const csrfToken = randomBytes(32).toString('hex');
  (await cookies()).set('pantrychef_csrf', csrfToken, { ...firebaseCookieOptions(request), maxAge: 600 });
  return Response.json({ csrfToken }, { headers: { 'Cache-Control': 'no-store' } });
}
