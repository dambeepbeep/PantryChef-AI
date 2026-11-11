// @vitest-environment node
import { expect, it, vi } from 'vitest';
vi.mock('@/lib/firebase/admin', () => ({ adminServices: () => { throw new Error('No cloud tests'); } }));
import { saveFirebaseRecipe } from '@/lib/firebase/recipe-service';
import { generateInput } from '@/lib/recipe/schema';
it('writes only the authenticated UID path with validated embedded recipe output', async () => {
  const writes: unknown[] = [];
  const deps = { save: async (uid: string, value: unknown) => { writes.push({ uid, value }); return 'recipe-a'; } };
  const input = generateInput.parse({ ingredients: ['rice'] });
  const output = { title: 'Rice', story: 'Simple supper.', cookMinutes: 15, caloriesPerServing: 200, ingredients: [{ name: 'rice', quantity: '1 cup', isFromUser: true }], steps: ['Cook rice.'], chefTips: ['Serve hot.'] };
  expect(await saveFirebaseRecipe('cook-a', input, output, deps)).toMatchObject({ id: 'recipe-a', servings: 2 });
  expect(writes[0]).toMatchObject({ uid: 'cook-a', value: { steps: ['Cook rice.'], preferences: { ingredients: ['rice'] } } });
  await expect(saveFirebaseRecipe('cook-a', input, {} as typeof output, deps)).rejects.toThrow();
  await expect(saveFirebaseRecipe('users/other', input, output, deps)).rejects.toThrow();
  expect(writes).toHaveLength(1);
});
