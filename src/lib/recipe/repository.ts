import 'server-only';
import { prisma } from '@/lib/db';
import { generateInput, parseRecipeOutput, recipePageSize, type GenerateRecipeInput, type RecipeOutput, type RecipeDetail, type RecipePage, type RecipeSummary } from './schema';
import { describeChecks } from './safety';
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

export type { RecipePage };
type UserId = number | string;
const firebase = () => import('@/lib/firebase/recipe-service');
function firebaseId(userId: UserId) { if (typeof userId !== 'string') throw new Error('Invalid Firebase identity'); return userId; }
function sqliteId(userId: UserId) { if (typeof userId !== 'number') throw new Error('Invalid SQLite identity'); return userId; }
const recipeId = (id: string) => /^\d{1,15}$/.test(id) ? Number(id) : null;
type Row = { id: number; title: string; cookMinutes: number; servings: number; createdAt: Date; favourites: unknown[] };
const summary = ({ id, title, cookMinutes, servings, createdAt, favourites }: Row): RecipeSummary => ({ id, title, cookMinutes, servings, createdAt: createdAt.toISOString(), favourite: favourites.length > 0 });
function parseJson(value: string): unknown { try { return JSON.parse(value); } catch { return null; } }

/** One page of a cook's recipes, newest first. Pass the previous page's `older` value to continue. */
export async function listRecipes(userId: UserId, before?: string): Promise<RecipePage> {
  const time = before ? Date.parse(before) : NaN; const cursor = Number.isNaN(time) ? undefined : new Date(time);
  if (usingFirebase()) return (await firebase()).listFirebaseRecipes(firebaseId(userId), cursor?.toISOString());
  const rows = await prisma.recipe.findMany({ where: { userId: sqliteId(userId), ...(cursor && { createdAt: { lt: cursor } }) }, orderBy: { createdAt: 'desc' }, take: recipePageSize + 1, include: { favourites: true } });
  const page = rows.slice(0, recipePageSize);
  return { recipes: page.map(summary), older: rows.length > recipePageSize ? page[page.length - 1].createdAt.toISOString() : undefined };
}
/** Returns null when this cook has no such recipe. */
export async function getRecipe(userId: UserId, id: string): Promise<RecipeDetail | null> {
  if (usingFirebase()) return (await firebase()).getFirebaseRecipe(firebaseId(userId), id);
  const key = recipeId(id); if (key === null) return null;
  const row = await prisma.recipe.findFirst({ where: { id: key, userId: sqliteId(userId) }, include: { ingredients: { orderBy: { id: 'asc' } }, steps: { orderBy: { stepNumber: 'asc' } }, favourites: true } });
  if (!row) return null;
  const preferences = generateInput.safeParse(parseJson(row.constraints)); const tips = parseJson(row.chefTips);
  return { ...summary(row), story: row.story, caloriesPerServing: row.caloriesPerServing, language: row.language,
    ingredients: row.ingredients.map(({ name, quantity, substitution, isFromUser }) => ({ name, quantity, substitution: substitution ?? undefined, isFromUser })),
    steps: row.steps.map(step => step.instruction), chefTips: Array.isArray(tips) ? tips.map(String) : [], ...(preferences.success && { safety: describeChecks(preferences.data) }) };
}
export async function listFavourites(userId: UserId): Promise<RecipeSummary[]> {
  if (usingFirebase()) return (await firebase()).listFirebaseFavourites(firebaseId(userId));
  const rows = await prisma.favourite.findMany({ where: { userId: sqliteId(userId) }, orderBy: { savedAt: 'desc' }, take: 100, include: { recipe: { include: { favourites: true } } } });
  return rows.map(row => summary(row.recipe));
}
/** Returns false when this cook has no such recipe. */
export async function setFavourite(userId: UserId, id: string, favourite: boolean): Promise<boolean> {
  if (usingFirebase()) return (await firebase()).setFirebaseFavourite(firebaseId(userId), id, favourite);
  const owner = sqliteId(userId); const key = recipeId(id);
  if (key === null || !await prisma.recipe.count({ where: { id: key, userId: owner } })) return false;
  if (favourite) await prisma.favourite.upsert({ where: { userId_recipeId: { userId: owner, recipeId: key } }, create: { userId: owner, recipeId: key }, update: {} });
  else await prisma.favourite.deleteMany({ where: { userId: owner, recipeId: key } });
  return true;
}
