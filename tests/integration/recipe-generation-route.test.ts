// @vitest-environment node
import { afterAll, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ user: null as null | { id: number }, invalid: false, unavailable: false, recipeErrorCode: undefined as undefined | string }));
vi.mock('@/lib/session', () => ({ getSessionUser: async () => { if (state.unavailable) throw new Error('service offline'); return state.user && { ...state.user, emailVerified: true }; } }));
vi.mock('@/lib/recipe/gemini', () => ({ generateRecipe: async () => {
  if (state.recipeErrorCode) throw Object.assign(new Error('recipe provider unavailable'), { code: state.recipeErrorCode });
  return state.invalid ? {} : { title: 'Egg rice', story: 'Pantry supper.', cookMinutes: 15, caloriesPerServing: 300, ingredients: [{ name: 'rice', quantity: '1 cup', isFromUser: true }], steps: ['Cook the rice.'], chefTips: ['Serve hot.'] };
} }));
import { POST } from '@/app/api/recipes/generate/route';
import { prisma } from '@/lib/db';
const request = (body: unknown) => new Request('http://localhost/api/recipes/generate', { method: 'POST', body: JSON.stringify(body) });
it('returns retryable JSON when session verification is unavailable', async () => {
  state.unavailable = true;
  try { const response = await POST(request({ ingredients: ['rice'] })); expect(response.status).toBe(503); expect(await response.json()).toHaveProperty('error'); }
  finally { state.unavailable = false; }
});
it('reports a busy recipe provider as a retryable service failure', async () => {
  state.user = { id: 1 };
  state.recipeErrorCode = 'PROVIDER_UNAVAILABLE';
  try {
    const response = await POST(request({ ingredients: ['rice'] }));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: 'Recipe service is busy. Please try again shortly.' });
  } finally { state.recipeErrorCode = undefined; state.user = null; }
});
afterAll(async () => { if (state.user) await prisma.user.delete({ where: { id: state.user.id } }); });
it('authenticates before validation and persists only validated recipes privately', async () => {
  expect((await POST(request({}))).status).toBe(401);
  state.user = await prisma.user.create({ data: { email: `recipe-${crypto.randomUUID()}@example.com`, displayName: 'Cook', passwordHash: 'test' } });
  expect((await POST(request({ ingredients: [] }))).status).toBe(400);
  const response = await POST(request({ ingredients: ['rice'] }));
  expect(response.status).toBe(201);
  const recipe = await response.json();
  expect(recipe.title).toBe('Egg rice');
  const stored = await prisma.recipe.findUniqueOrThrow({ where: { id: recipe.id }, include: { steps: true } });
  expect(stored.userId).toBe(state.user.id); expect(stored.steps[0].stepNumber).toBe(1);
  state.invalid = true;
  expect((await POST(request({ ingredients: ['rice'] }))).status).toBe(502);
  expect(await prisma.recipe.count({ where: { userId: state.user.id } })).toBe(1);
});
