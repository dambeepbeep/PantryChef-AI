// @vitest-environment node
import { afterAll, beforeAll, expect, it } from 'vitest';
import { prisma } from '@/lib/db';
import { generateInput } from '@/lib/recipe/schema';
import { getRecipe, listFavourites, listRecipes, saveRecipe, setFavourite } from '@/lib/recipe/repository';
let cook = 0; let other = 0; const ids: number[] = [];
const output = (title: string) => ({ title, story: 'Supper.', cookMinutes: 15, caloriesPerServing: 300, ingredients: [{ name: 'rice', quantity: '1 cup', isFromUser: true }], steps: ['First.', 'Second.', 'Third.'], chefTips: ['Rest it.'] });
beforeAll(async () => {
  const make = async () => (await prisma.user.create({ data: { email: `history-${crypto.randomUUID()}@example.com`, displayName: 'Cook', passwordHash: 'test' } })).id;
  cook = await make(); other = await make();
  for (let index = 0; index < 23; index++) {
    const saved = await saveRecipe(cook, generateInput.parse({ ingredients: ['rice'], diet: 'halal', allergies: ['kiwi'] }), output(`Dish ${index}`));
    ids.push(Number(saved.id));
    await prisma.recipe.update({ where: { id: Number(saved.id) }, data: { createdAt: new Date(Date.UTC(2026, 0, 1, 0, index)) } });
  }
});
afterAll(async () => { await prisma.user.deleteMany({ where: { id: { in: [cook, other] } } }); });
it('lists the newest recipes first and continues with older ones', async () => {
  const first = await listRecipes(cook);
  expect(first.recipes).toHaveLength(20); expect(first.recipes[0].title).toBe('Dish 22'); expect(first.older).toBeTruthy();
  const second = await listRecipes(cook, first.older);
  expect(second.recipes.map(recipe => recipe.title)).toEqual(['Dish 2', 'Dish 1', 'Dish 0']); expect(second.older).toBeUndefined();
});
it('reopens a whole recipe with its steps in order and its safety limits', async () => {
  expect(await getRecipe(cook, String(ids[0]))).toMatchObject({ ...output('Dish 0'), id: ids[0], servings: 2, favourite: false, safety: { diet: 'halal', allergies: ['kiwi'], nameOnly: ['kiwi'] } });
});
it('hides recipes from other people and handles unknown ids', async () => {
  expect((await listRecipes(other)).recipes).toEqual([]);
  expect(await getRecipe(other, String(ids[0]))).toBeNull();
  expect(await setFavourite(other, String(ids[0]), true)).toBe(false);
  for (const id of ['999999999', 'abc', '../1', '1.5', '']) expect(await getRecipe(cook, id)).toBeNull();
});
it('adds and removes favourites, and repeating either is harmless', async () => {
  for (const id of [ids[0], ids[0], ids[5]]) expect(await setFavourite(cook, String(id), true)).toBe(true);
  expect((await listFavourites(cook)).map(recipe => recipe.title).sort()).toEqual(['Dish 0', 'Dish 5']);
  expect((await getRecipe(cook, String(ids[0])))?.favourite).toBe(true);
  expect((await listRecipes(cook, (await listRecipes(cook)).older)).recipes.at(-1)).toMatchObject({ title: 'Dish 0', favourite: true });
  for (let index = 0; index < 2; index++) expect(await setFavourite(cook, String(ids[0]), false)).toBe(true);
  expect((await listFavourites(cook)).map(recipe => recipe.title)).toEqual(['Dish 5']);
  expect(await getRecipe(cook, String(ids[0]))).toMatchObject({ favourite: false });
});
