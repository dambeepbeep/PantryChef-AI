import 'server-only';
import { prisma } from '@/lib/db';
import { parseRecipeOutput, type GenerateRecipeInput, type RecipeOutput, type RecipeDetail } from './schema';
import { usingFirebase } from '@/lib/backend';
export async function saveRecipe(userId: number | string, input: GenerateRecipeInput, value: RecipeOutput): Promise<RecipeDetail> {
  if (usingFirebase()) {
    if (typeof userId !== 'string') throw new Error('Invalid Firebase identity');
    const { saveFirebaseRecipe } = await import('@/lib/firebase/recipe-service');
    return saveFirebaseRecipe(userId, input, value);
  }
  if (typeof userId !== 'number') throw new Error('Invalid SQLite identity');
  const output = parseRecipeOutput(value);
  const recipe = await prisma.recipe.create({ data: {
    userId, mode: input.mode, language: input.language, diet: input.diet, allergies: JSON.stringify(input.allergies), constraints: JSON.stringify(input),
    servings: input.servings, difficulty: input.difficulty, title: output.title, story: output.story, cookMinutes: output.cookMinutes,
    caloriesPerServing: output.caloriesPerServing, chefTips: JSON.stringify(output.chefTips),
    ingredients: { create: output.ingredients }, steps: { create: output.steps.map((instruction, index) => ({ instruction, stepNumber: index + 1 })) }
  } });
  return { ...output, id: recipe.id, servings: input.servings, language: input.language, createdAt: recipe.createdAt.toISOString() };
}
