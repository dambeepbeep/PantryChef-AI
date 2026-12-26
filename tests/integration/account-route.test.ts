// @vitest-environment node
import { beforeEach, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ user: null as null | { id: string; email: string }, confirmed: true, down: false, calls: 0, cookies: new Map<string, { value: string; maxAge?: number }>() }));
vi.mock('next/headers', () => ({ cookies: async () => ({ set: (name: string, value: string, options: { maxAge?: number }) => state.cookies.set(name, { value, maxAge: options.maxAge }) }) }));
vi.mock('@/lib/session', () => ({ getSessionUser: async () => state.user, sessionCookie: 'pantrychef_session', cookieOptions: {} }));
vi.mock('@/lib/account', () => ({ deleteAccount: async () => { state.calls++; if (state.down) throw new Error('offline'); return state.confirmed; } }));
import { DELETE } from '@/app/api/account/route';
const send = (origin: string | null = 'http://localhost') => DELETE(new Request('http://localhost/api/account', { method: 'DELETE', headers: origin ? { origin } : {}, body: '{"password":"x"}' }));
beforeEach(() => { Object.assign(state, { user: { id: 'cook', email: 'cook@example.com' }, confirmed: true, down: false, calls: 0 }); state.cookies.clear(); });
it('deletes the account and signs the browser out', async () => {
  expect((await send()).status).toBe(200);
  for (const name of ['pantrychef_session', 'pantrychef_firebase_session']) expect(state.cookies.get(name)).toEqual({ value: '', maxAge: 0 });
});
it('refuses anonymous and cross-site requests, including those with no origin', async () => {
  for (const origin of [null, 'https://evil.example']) expect((await send(origin)).status).toBe(403);
  state.user = null; expect((await send()).status).toBe(401); expect(state.calls).toBe(0);
});
it('stays signed in when the password is wrong or the service is down', async () => {
  state.confirmed = false; expect((await send()).status).toBe(403);
  state.down = true; expect((await send()).status).toBe(503); expect(state.cookies.size).toBe(0);
});
