// @vitest-environment node
import { beforeEach, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ user: null as null | { id: string }, found: true, down: false, calls: [] as unknown[][] }));
vi.mock('@/lib/session', () => ({ getSessionUser: async () => state.user }));
vi.mock('@/lib/recipe/repository', () => ({ setFavourite: async (...args: unknown[]) => { if (state.down) throw new Error('offline'); state.calls.push(args); return state.found; } }));
import { PUT } from '@/app/api/recipes/[id]/favourite/route';
const put = (body: unknown, headers = {}) => PUT(new Request('http://localhost/api/recipes/r1/favourite', { method: 'PUT', headers, body: JSON.stringify(body) }), { params: Promise.resolve({ id: 'r1' }) });
beforeEach(() => { Object.assign(state, { user: { id: 'cook' }, found: true, down: false, calls: [] }); });
it('saves the choice for the signed-in cook', async () => {
  const response = await put({ favourite: true });
  expect(response.status).toBe(200); expect(await response.json()).toEqual({ favourite: true }); expect(state.calls).toEqual([['cook', 'r1', true]]);
});
it('refuses anonymous, cross-site and malformed requests without saving', async () => {
  state.user = null; expect((await put({ favourite: true })).status).toBe(401);
  state.user = { id: 'cook' }; expect((await put({ favourite: true }, { origin: 'https://evil.example' })).status).toBe(403);
  expect((await put({ favourite: 'yes' })).status).toBe(400); expect(state.calls).toEqual([]);
});
it('reports a missing recipe and an unavailable service', async () => {
  state.found = false; expect((await put({ favourite: true })).status).toBe(404);
  state.down = true; expect((await put({ favourite: true })).status).toBe(503);
});
