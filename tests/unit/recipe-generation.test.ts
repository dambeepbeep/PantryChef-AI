// @vitest-environment node
import { expect, it } from 'vitest';
import { generateInput } from '@/lib/recipe/schema';
import { buildRecipeGenerationConfig, generateRecipe, RecipeError } from '@/lib/recipe/gemini';
import { buildRecipePrompt } from '@/lib/recipe/prompt';
const input = { ingredients: [' Rice ', 'rice', 'egg'], diet: 'none', allergies: ['peanut'], maxMinutes: 30, servings: 2, difficulty: 'easy', language: 'en', mode: 'standard' };
export const output = { title: 'Egg rice', story: 'A quick pantry meal.', cookMinutes: 15, caloriesPerServing: 320, ingredients: [{ name: 'rice', quantity: '1 cup', isFromUser: true }], steps: ['Cook rice until tender.', 'Serve hot.'], chefTips: ['Rest before serving.'] };
it('normalizes ingredients and rejects empty and excessive inputs', () => {
  expect(generateInput.parse({ ...input, ingredients: ['rice,egg,bread', ' Egg '] }).ingredients).toEqual(['rice', 'egg', 'bread']);
  expect(generateInput.safeParse({ ...input, ingredients: Array(30).fill('rice,egg') }).success).toBe(true);
  expect(generateInput.safeParse({ ...input, ingredients: Array.from({ length: 16 }, (_, index) => `a${index},b${index}`) }).success).toBe(false);
  expect(generateInput.parse(input).ingredients).toEqual(['rice', 'egg']);
  expect(generateInput.safeParse({ ...input, ingredients: [] }).success).toBe(false);
  expect(generateInput.safeParse({ ...input, servings: 0 }).success).toBe(false);
});
it('prompts with every constraint and treats ingredients as data', () => {
  const prompt = buildRecipePrompt(generateInput.parse(input));
  for (const text of ['peanut', '30', '2', 'easy', 'en', 'untrusted', 'substitution']) expect(prompt).toContain(text);
});
it('prompts with the exact JSON output shape the schema validates', () => {
  const prompt = buildRecipePrompt(generateInput.parse(input));
  for (const key of ['title', 'story', 'cookMinutes', 'caloriesPerServing', 'ingredients', 'quantity', 'substitution', 'isFromUser', 'steps', 'chefTips']) expect(prompt).toContain(`"${key}"`);
});
it('uses JSON mode without provider schema processing', () => {
  expect(buildRecipeGenerationConfig()).toEqual({ responseMimeType: 'application/json' });
});
it('retries invalid output exactly once and returns only validated recipes', async () => {
  let calls = 0;
  const recipe = await generateRecipe(generateInput.parse(input), async () => ++calls === 1 ? '{"title":"missing"}' : JSON.stringify(output));
  expect(recipe.title).toBe('Egg rice'); expect(calls).toBe(2);
  calls = 0;
  await expect(generateRecipe(generateInput.parse(input), async () => { calls++; return '{}'; })).rejects.toBeInstanceOf(RecipeError);
  expect(calls).toBe(2);
});
it('retries once when the recipe provider is temporarily unavailable', async () => {
  let calls = 0;
  const recipe = await generateRecipe(generateInput.parse(input), async () => {
    calls++;
    if (calls === 1) throw new Error('Gemini returned 503 UNAVAILABLE');
    return JSON.stringify(output);
  });
  expect(recipe.title).toBe('Egg rice');
  expect(calls).toBe(2);
});
it('rejects recipes exceeding the time limit and allergens in substitutions', async () => {
  await expect(generateRecipe(generateInput.parse(input), async () => JSON.stringify({ ...output, cookMinutes: 60 }))).rejects.toThrow();
  await expect(generateRecipe(generateInput.parse(input), async () => JSON.stringify({ ...output, ingredients: [{ ...output.ingredients[0], substitution: 'peanut butter' }] }))).rejects.toThrow();
});
