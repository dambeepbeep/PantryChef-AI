// @vitest-environment node
import { expect, it, vi } from 'vitest';
vi.mock('@/lib/firebase/admin', () => ({ adminServices: () => { throw new Error('No cloud tests'); } }));
import { getFirebaseRecipe, listFirebaseFavourites, listFirebaseRecipes, setFirebaseFavourite, type HistoryPort } from '@/lib/firebase/recipe-service';
const stored = (title: string, createdAt: string) => ({ title, story: 'Supper.', cookMinutes: 15, caloriesPerServing: 300, ingredients: [{ name: 'rice', quantity: '1 cup', isFromUser: true }], steps: ['Cook.'], chefTips: ['Rest.'], servings: 3, language: 'ms', mode: 'standard', createdAt, preferences: { ingredients: ['rice'], diet: 'vegan', allergies: [], maxMinutes: 30, servings: 3, difficulty: 'easy', language: 'ms', mode: 'standard' } });
function memory(recipes: Record<string, object>) {
  const favourites = new Map<string, string>(); const owners: string[] = [];
  const port: HistoryPort = {
    recipes: async (uid, limit, before) => { owners.push(uid); return Object.entries(recipes).map(([id, data]) => ({ id, data: data as Record<string, unknown> })).filter(({ data }) => !before || String(data.createdAt) < before).sort((a, b) => String(b.data.createdAt).localeCompare(String(a.data.createdAt))).slice(0, limit); },
    recipe: async (uid, id) => { owners.push(uid); return recipes[id] as Record<string, unknown> | undefined; },
    favouriteIds: async uid => { owners.push(uid); return [...favourites.keys()].reverse(); },
    isFavourite: async (uid, id) => { owners.push(uid); return favourites.has(id); },
    setFavourite: async (uid, id, savedAt) => { owners.push(uid); if (savedAt) favourites.set(id, savedAt); else favourites.delete(id); }
  };
  return { port, favourites, owners };
}
it('lists, pages and marks favourites under the signed-in account only', async () => {
  const recipes = Object.fromEntries(Array.from({ length: 21 }, (_, index) => [`r${index}`, stored(`Dish ${index}`, new Date(Date.UTC(2026, 0, 1, 0, index)).toISOString())]));
  const { port, owners } = memory(recipes);
  expect(await setFirebaseFavourite('cook', 'r20', true, port)).toBe(true);
  const first = await listFirebaseRecipes('cook', undefined, port);
  expect(first.recipes).toHaveLength(20); expect(first.recipes[0]).toMatchObject({ id: 'r20', title: 'Dish 20', favourite: true });
  const second = await listFirebaseRecipes('cook', first.older, port);
  expect(second.recipes.map(recipe => recipe.id)).toEqual(['r0']); expect(second.older).toBeUndefined();
  expect(new Set(owners)).toEqual(new Set(['cook']));
});
it('reopens a recipe with its servings, language and safety limits', async () => {
  const { port } = memory({ a: stored('Rice', '2026-01-01T00:00:00.000Z') });
  expect(await getFirebaseRecipe('cook', 'a', port)).toMatchObject({ id: 'a', title: 'Rice', servings: 3, language: 'ms', favourite: false, safety: { diet: 'vegan', allergies: [], nameOnly: [] } });
  expect(await getFirebaseRecipe('cook', 'missing', port)).toBeNull();
});
it('skips damaged records instead of breaking the whole list', async () => {
  const { port } = memory({ good: stored('Rice', '2026-01-02T00:00:00.000Z'), bad: { createdAt: '2026-01-01T00:00:00.000Z' } });
  expect((await listFirebaseRecipes('cook', undefined, port)).recipes.map(recipe => recipe.id)).toEqual(['good']);
  expect(await getFirebaseRecipe('cook', 'bad', port)).toBeNull();
});
it('lists favourites latest first, and will not favourite a recipe that is not there', async () => {
  const { port, favourites } = memory({ a: stored('A', '2026-01-01T00:00:00.000Z'), b: stored('B', '2026-01-02T00:00:00.000Z') });
  await setFirebaseFavourite('cook', 'b', true, port); await setFirebaseFavourite('cook', 'a', true, port); favourites.set('gone', 'x');
  expect((await listFirebaseFavourites('cook', port)).map(recipe => recipe.id)).toEqual(['a', 'b']);
  expect(await setFirebaseFavourite('cook', 'missing', true, port)).toBe(false); expect(favourites.has('missing')).toBe(false);
});
it('rejects ids that could reach another document', async () => {
  const { port, owners } = memory({});
  await expect(listFirebaseRecipes('a/b', undefined, port)).rejects.toThrow();
  for (const id of ['a/b', '..', '', 'x'.repeat(200)]) { expect(await getFirebaseRecipe('cook', id, port)).toBeNull(); expect(await setFirebaseFavourite('cook', id, true, port)).toBe(false); }
  expect(owners).toEqual([]);
});
