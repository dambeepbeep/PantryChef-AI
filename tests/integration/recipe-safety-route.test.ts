// @vitest-environment node
import { beforeEach, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ verified: true as boolean | undefined, reserved: 0, reached: '', limitDown: false, code: '', generated: 0, released: 0 }));
vi.mock('@/lib/session', () => ({ getSessionUser: async () => ({ id: 'cook', emailVerified: state.verified }) }));
vi.mock('@/lib/recipe/daily-limit', () => ({
  dailyLimit: () => 10,
  reserveRecipe: async () => { state.reserved++; if (state.limitDown) throw new Error('offline'); return state.reached ? { reached: state.reached } : { release: async () => { state.released++; } }; }
}));
vi.mock('@/lib/recipe/gemini', () => ({ generateRecipe: async () => {
  state.generated++; if (state.code) throw Object.assign(new Error(state.code), { code: state.code }); return { title: 'Rice' };
} }));
vi.mock('@/lib/recipe/repository', () => ({ saveRecipe: async (_id: string, _input: unknown, recipe: object) => ({ ...recipe, id: 'r1' }) }));
import { POST } from '@/app/api/recipes/generate/route';
const post = (body: object) => POST(new Request('http://localhost/api/recipes/generate', { method: 'POST', body: JSON.stringify(body) }));
beforeEach(() => { Object.assign(state, { verified: true, reserved: 0, reached: '', limitDown: false, code: '', generated: 0, released: 0 }); });
it('explains a clash between ingredients and limits without calling the AI', async () => {
  const response = await post({ ingredients: ['pork'], diet: 'halal' });
  expect(response.status).toBe(400); expect((await response.json()).error).toMatch(/pork.*halal/i); expect(state.generated).toBe(0);
});
it.each([false, undefined])('needs a confirmed email before using any allowance (%s)', async verified => {
  state.verified = verified; const response = await post({ ingredients: ['rice'] });
  expect(response.status).toBe(403); expect((await response.json()).error).toMatch(/confirm your email/i); expect(state.reserved).toBe(0); expect(state.generated).toBe(0);
});
it('stops at the daily limit without calling the AI', async () => {
  state.reached = 'person'; const response = await post({ ingredients: ['rice'] });
  expect(response.status).toBe(429); expect((await response.json()).error).toContain('10'); expect(state.generated).toBe(0);
});
it('explains when the whole app has reached its limit, without calling the AI', async () => {
  state.reached = 'app'; const response = await post({ ingredients: ['rice'] });
  expect(response.status).toBe(429); expect((await response.json()).error).toMatch(/PantryChef.*tomorrow/); expect(state.generated).toBe(0);
});
it('does not call the AI when the limit cannot be checked', async () => {
  state.limitDown = true; expect((await post({ ingredients: ['rice'] })).status).toBe(503); expect(state.generated).toBe(0);
});
it('says when no recipe could safely fit the limits', async () => {
  state.code = 'UNSAFE_RECIPE'; const response = await post({ ingredients: ['rice'], allergies: ['peanuts'] });
  expect(response.status).toBe(422); expect((await response.json()).error).toMatch(/allerg/i); expect(state.released).toBe(0);
});
it('does not count a recipe when the AI service was unavailable', async () => {
  state.code = 'PROVIDER_UNAVAILABLE'; expect((await post({ ingredients: ['rice'] })).status).toBe(503); expect(state.released).toBe(1);
});
it('returns what was checked with the recipe', async () => {
  const response = await post({ ingredients: ['rice'], allergies: ['kiwi'] });
  expect(response.status).toBe(201); expect((await response.json()).safety).toEqual({ diet: 'none', allergies: ['kiwi'], nameOnly: ['kiwi'] });
});
