// @vitest-environment node
import { afterAll, beforeEach, expect, it, vi } from 'vitest';
const jar = vi.hoisted(() => new Map<string, string>());
vi.mock('next/headers', () => ({ cookies: async () => ({ get: (name: string) => jar.has(name) ? { value: jar.get(name) } : undefined, set: (name: string, value: string) => jar.set(name, value) }) }));
import { POST as register } from '@/app/api/auth/register/route';
import { POST as login } from '@/app/api/auth/login/route';
import { POST as logout } from '@/app/api/auth/logout/route';
import { getSessionUser } from '@/lib/session';
import { prisma } from '@/lib/db';
const email = `route-${crypto.randomUUID()}@example.com`;
beforeEach(() => { process.env.SESSION_SECRET = 'route-test-secret-at-least-32-characters'; });
afterAll(async () => { await prisma.user.deleteMany({ where: { email } }); jar.clear(); });
const request = (body: unknown) => new Request('http://localhost/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
it('registers, establishes a session, rejects duplicate accounts and logs out', async () => {
  expect((await register(request({ displayName: 'Cook', email, password: 'Pantry123' }))).status).toBe(201);
  expect((await getSessionUser())?.email).toBe(email);
  expect((await register(request({ displayName: 'Cook', email, password: 'Pantry123' }))).status).toBe(409);
  expect((await logout(request({}))).status).toBe(200);
  expect(await getSessionUser()).toBeNull();
  expect((await login(request({ email, password: 'incorrect' }))).status).toBe(401);
  expect((await login(request({ email, password: 'Pantry123' }))).status).toBe(200);
  expect((await getSessionUser())?.email).toBe(email);
});
it('returns safe errors for malformed and invalid input', async () => {
  expect((await register(request({ displayName: 'Cook', email, password: 'short' }))).status).toBe(400);
  const response = await login(new Request('http://localhost/api/auth', { method: 'POST', body: '{' }));
  expect(response.status).toBe(400);
  expect(await response.text()).not.toContain('SESSION_SECRET');
});
