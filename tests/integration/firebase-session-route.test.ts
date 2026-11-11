// @vitest-environment node
import { expect, it, vi } from 'vitest';
const values = vi.hoisted(() => new Map<string, string>([['pantrychef_csrf', 'test-csrf-token']]));
vi.mock('next/headers', () => ({ cookies: async () => ({ get: (name: string) => values.has(name) ? { value: values.get(name) } : undefined, set: (name: string, value: string) => values.set(name, value) }) }));
vi.mock('@/lib/firebase/session-service', () => ({ exchangeSession: async () => 'firebase-session', InvalidSession: class extends Error {} }));
import { POST } from '@/app/api/auth/session/route';
function request(csrfToken: string, origin = 'http://localhost') { return new Request('http://localhost/api/auth/session', { method: 'POST', headers: { origin }, body: JSON.stringify({ idToken: 'id-token', csrfToken }) }); }
it('requires matching CSRF and same origin before setting a session', async () => {
  expect((await POST(request('wrong'))).status).toBe(403);
  expect((await POST(request('test-csrf-token', 'https://evil.example'))).status).toBe(403);
  expect(values.has('pantrychef_firebase_session')).toBe(false);
  expect((await POST(request('test-csrf-token'))).status).toBe(200);
  expect(values.get('pantrychef_firebase_session')).toBe('firebase-session');
});
