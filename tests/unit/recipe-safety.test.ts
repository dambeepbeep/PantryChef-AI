// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { generateRecipe, RecipeError } from '@/lib/recipe/gemini';
import { generateInput } from '@/lib/recipe/schema';
import { describeChecks, findConflicts, findInputConflicts } from '@/lib/recipe/safety';

const recipe = (name: string, extra: object = {}) => ({
  title: 'Dinner', story: 'A quick meal.', cookMinutes: 15, caloriesPerServing: 300,
  ingredients: [{ name, quantity: '1 cup', isFromUser: true }], steps: ['Cook until done.'], chefTips: ['Serve hot.'], ...extra
});
const input = (options: object = {}) => generateInput.parse({ ingredients: ['rice'], ...options });

describe('allergies', () => {
  it.each([
    ['peanuts', 'peanut butter'], ['peanuts', 'kacang tanah'], ['shellfish', 'prawns'], ['shellfish', 'udang kering'],
    ['prawns', 'belacan'], ['seafood', 'ikan bilis'], ['seafood', 'crab'], ['nuts', 'cashews'], ['nuts', 'peanut oil'],
    ['kacang', 'gajus'], ['dairy', 'cheddar'], ['milk', 'mentega'], ['egg', 'mayonnaise'], ['telur', 'eggs'],
    ['gluten', 'soy sauce'], ['wheat', 'tepung gandum'], ['soy', 'tauhu'], ['fish', 'anchovies'], ['sesame', 'tahini'],
    ['kiwi', 'kiwis'], ['strawberries', 'strawberry jam'], ['coconut', 'santan']
  ])('allergy to %s blocks %s', (allergy, food) => {
    expect(findConflicts(recipe(food), input({ allergies: [allergy] }))).not.toEqual([]);
  });
  it.each([
    ['egg', 'eggplant'], ['milk', 'coconut milk'], ['milk', 'santan'], ['dairy', 'peanut butter'], ['nuts', 'doughnut peach'],
    ['nuts', 'coconut'], ['shellfish', 'oyster mushrooms'], ['gluten', 'rice flour'], ['gluten', 'gluten-free soy sauce'],
    ['gluten', 'tepung beras'], ['wheat', 'buckwheat'], ['peanuts', 'peanut-free granola'], ['none', 'none-stick spray']
  ])('allergy to %s allows %s', (allergy, food) => {
    expect(findConflicts(recipe(food), input({ allergies: [allergy] }))).toEqual([]);
  });
  it.each([
    ['title', { title: 'Prawn rice' }], ['story', { story: 'Inspired by crab curry.' }], ['steps', { steps: ['Add the udang.'] }],
    ['tips', { chefTips: ['Finish with oyster sauce.'] }],
    ['substitution', { ingredients: [{ name: 'tofu', quantity: '1', substitution: 'shrimp', isFromUser: true }] }]
  ])('checks the %s, not only ingredient names', (_field, extra) => {
    expect(findConflicts(recipe('rice', extra), input({ allergies: ['shellfish'] }))).not.toEqual([]);
  });
  it('allows prose that says the allergen is absent', () => {
    const safe = recipe('rice', { story: 'Made without peanuts.', chefTips: ['Tanpa kacang tanah.'] });
    expect(findConflicts(safe, input({ allergies: ['peanuts'] }))).toEqual([]);
  });
});

describe('diets', () => {
  it.each([
    ['halal', 'pork'], ['halal', 'bacon'], ['halal', 'white wine'], ['halal', 'mirin'], ['halal', 'babi'], ['halal', 'gelatin'],
    ['vegetarian', 'chicken stock'], ['vegetarian', 'ayam'], ['vegetarian', 'fish sauce'], ['vegetarian', 'belacan'],
    ['vegan', 'chicken'], ['vegan', 'honey'], ['vegan', 'telur'], ['vegan', 'butter'], ['vegan', 'vegetarian cheese'],
    ['gluten-free', 'spaghetti'], ['gluten-free', 'kicap']
  ])('%s blocks %s', (diet, food) => {
    expect(findConflicts(recipe(food), input({ diet }))).not.toEqual([]);
  });
  it.each([
    ['halal', 'chicken'], ['halal', 'turkey bacon'], ['halal', 'ginger beer'], ['halal', 'apple cider vinegar'],
    ['vegetarian', 'telur ayam'], ['vegetarian', 'goat cheese'], ['vegetarian', 'vegetarian sausages'],
    ['vegan', 'vegan cheese'], ['vegan', 'coconut cream'], ['vegan', 'butternut squash'], ['vegan', 'honeydew'],
    ['gluten-free', 'corn tortillas'], ['gluten-free', 'rice noodles'], ['none', 'pork']
  ])('%s allows %s', (diet, food) => {
    expect(findConflicts(recipe(food), input({ diet }))).toEqual([]);
  });
});

it('finds ingredients the cook typed that clash with their own limits', () => {
  expect(findInputConflicts(input({ ingredients: ['rice', 'pork'], diet: 'halal' }))).toEqual([{ found: 'pork', rule: 'halal' }]);
  expect(findInputConflicts(input({ ingredients: ['rice', 'udang'], allergies: ['shellfish'] }))).toEqual([{ found: 'udang', rule: 'shellfish' }]);
  expect(findInputConflicts(input({ ingredients: ['rice', 'egg'], diet: 'halal' }))).toEqual([]);
});
it('reports which limits were checked and which allergies are only matched by name', () => {
  expect(describeChecks(input({ diet: 'halal', allergies: ['peanuts', 'kiwi', 'none'] }))).toEqual({ diet: 'halal', allergies: ['peanuts', 'kiwi'], nameOnly: ['kiwi'] });
});
it('names the clash when asking for a corrected recipe', async () => {
  const prompts: string[] = [];
  const result = await generateRecipe(input({ diet: 'halal' }), async prompt => { prompts.push(prompt); return JSON.stringify(recipe(prompts.length === 1 ? 'bacon' : 'egg')); });
  expect(result.ingredients[0].name).toBe('egg');
  expect(prompts[1]).toContain('bacon');
});
it('refuses rather than returning a recipe that stays unsafe', async () => {
  const attempt = generateRecipe(input({ allergies: ['peanuts'] }), async () => JSON.stringify(recipe('peanut butter')));
  await expect(attempt).rejects.toBeInstanceOf(RecipeError);
  await expect(attempt).rejects.toMatchObject({ code: 'UNSAFE_RECIPE' });
});
it.each([
  ['kiwi and egg', 'kiwi'], ['kiwi and egg', 'eggs'], ['udang dan kiwi', 'kiwi'], ['allergic to kiwi', 'kiwi'], ['kiwi allergy', 'kiwi'], ['alahan kiwi', 'kiwi']
])('understands an allergy written as "%s" when a recipe has %s', (allergy, food) => {
  expect(findConflicts(recipe(food), input({ allergies: [allergy] }))).not.toEqual([]);
});
it('splits joined allergies so each unknown one is reported', () => {
  expect(describeChecks(input({ allergies: ['kiwi and egg'] }))).toMatchObject({ allergies: ['kiwi', 'egg'], nameOnly: ['kiwi'] });
});
