// @vitest-environment node
import { afterAll, expect, it } from 'vitest';
import { deleteAccount } from '@/lib/account';
import { registerUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { saveRecipe, setFavourite } from '@/lib/recipe/repository';
import { generateInput } from '@/lib/recipe/schema';
const emails = [0, 1].map(() => `delete-${crypto.randomUUID()}@example.com`);
afterAll(async () => { await prisma.user.deleteMany({ where: { email: { in: emails } } }); });
it('deletes one person and everything they saved, only with their password', async () => {
  const [cook, other] = await Promise.all(emails.map(email => registerUser({ displayName: 'Cook', email, password: 'Pantry123' })));
  const recipe = { title: 'Rice', story: 'Supper.', cookMinutes: 10, caloriesPerServing: 200, ingredients: [{ name: 'rice', quantity: '1', isFromUser: true }], steps: ['Cook.'], chefTips: ['Rest.'] };
  for (const user of [cook, other]) { const saved = await saveRecipe(user.id, generateInput.parse({ ingredients: ['rice'] }), recipe); await setFavourite(user.id, String(saved.id), true); }
  for (const body of [{ password: 'wrong-password' }, {}, null]) expect(await deleteAccount(cook, body)).toBe(false);
  expect(await prisma.recipe.count({ where: { userId: cook.id } })).toBe(1);
  expect(await deleteAccount(cook, { password: 'Pantry123' })).toBe(true);
  expect(await prisma.user.count({ where: { id: cook.id } })).toBe(0); expect(await prisma.recipe.count({ where: { userId: cook.id } })).toBe(0); expect(await prisma.favourite.count({ where: { userId: cook.id } })).toBe(0);
  expect(await prisma.recipe.count({ where: { userId: other.id } })).toBe(1);
});
