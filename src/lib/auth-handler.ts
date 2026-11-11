import 'server-only';
import { ZodError } from 'zod';
import { registerUser, verifyCredentials } from './auth';
import { loginSchema } from './validation/auth';
import { createSession } from './session';
import { usingFirebase } from './backend';
export async function handleAuth(request: Request, mode: 'login' | 'register') {
  if (usingFirebase()) return Response.json({ error: 'Use Firebase sign-in.' }, { status: 410 });
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return Response.json({ error: 'Request not allowed.' }, { status: 403 });
  try {
    const input = await request.json();
    let user;
    if (mode === 'register') user = await registerUser(input);
    else {
      const parsed = loginSchema.parse(input);
      user = await verifyCredentials(parsed.email, parsed.password);
    }
    if (!user) return Response.json({ error: 'Email or password is incorrect.' }, { status: 401 });
    await createSession(user.id);
    return Response.json({ user }, { status: mode === 'register' ? 201 : 200 });
  } catch (error) {
    if (error instanceof ZodError || error instanceof SyntaxError) return Response.json({ error: 'Check your name, email and password. Passwords need 8–72 bytes.' }, { status: 400 });
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') return Response.json({ error: 'Unable to create an account with these details.' }, { status: 409 });
    console.error('Authentication failure', error instanceof Error ? error.name : 'Unknown', error && typeof error === 'object' && 'code' in error ? error.code : 'no-code');
    return Response.json({ error: 'Unable to sign in right now. Please try again.' }, { status: 503 });
  }
}
