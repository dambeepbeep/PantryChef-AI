// @vitest-environment node
import { beforeEach, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ allowed: true, limitDown: false, code: '', generated: 0, released: 0 }));
vi.mock('@/lib/session', () => ({ getSessionUser: async () => ({ id: 'cook' }) }));
vi.mock('@/lib/recipe/daily-limit', () => ({
  dailyLimit: () => 10,
  reserveRecipe: async () => { if (state.limitDown) throw new Error('offline'); return state.allowed ? { release: async () => { state.released++; } } : null; }
}));
vi.mock('@/lib/recipe/gemini', () => ({ generateRecipe: async () => {
  state.generated++; if (state.code) throw Object.assign(new Error(state.code), { code: state.code }); return { title: 'Rice' };
} }));
vi.mock('@/lib/recipe/repository', () => ({ saveRecipe: async (_id: string, _input: unknown, recipe: object) => ({ ...recipe, id: 'r1' }) }));
import { POST } from '@/app/api/recipes/generate/route';
const post = (body: object) => POST(new Request('http://localhost/api/recipes/generate', { method: 'POST', body: JSON.stringify(body) }));
beforeEach(() => { Object.assign(state, { allowed: true, limitDown: false, code: '', generated: 0, released: 0 }); });
it('explains a clash between ingredients and limits without calling the AI', async () => {
  const response = await post({ ingredients: ['pork'], diet: 'halal' });
  expect(response.status).toBe(400); expect((await response.json()).error).toMatch(/pork.*halal/i); expect(state.generated).toBe(0);
});
it('stops at the daily limit without calling the AI', async () => {
  state.allowed = false; const response = await post({ ingredients: ['rice'] });
  expect(response.status).toBe(429); expect((await response.json()).error).toContain('10'); expect(state.generated).toBe(0);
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
