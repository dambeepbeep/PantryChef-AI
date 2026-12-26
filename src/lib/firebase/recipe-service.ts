import 'server-only';
import { adminServices } from './admin';
import { generateInput, parseRecipeOutput, recipeOutput, recipePageSize, type GenerateRecipeInput, type RecipeDetail, type RecipeOutput, type RecipePage, type RecipeSummary } from '@/lib/recipe/schema';
import { describeChecks } from '@/lib/recipe/safety';
function validUid(uid: string) { if (!uid || uid.includes('/') || uid.length > 128) throw new Error('Invalid user'); }
export async function saveFirebaseRecipe(uid: string, input: GenerateRecipeInput, value: RecipeOutput, port = {
  save: async (owner: string, data: object) => { const { db } = adminServices(); const ref = db.collection('users').doc(owner).collection('recipes').doc(); await ref.create(data); return ref.id; }
}) {
  validUid(uid); const output = parseRecipeOutput(value); const createdAt = new Date().toISOString();
  const id = await port.save(uid, { ...output, servings: input.servings, language: input.language, mode: input.mode, preferences: input, createdAt });
  return { ...output, id, servings: input.servings, language: input.language, createdAt };
}
type Stored = Record<string, unknown>;
export type HistoryPort = {
  recipes(uid: string, limit: number, before?: string): Promise<{ id: string; data: Stored }[]>;
  recipe(uid: string, id: string): Promise<Stored | undefined>;
  favouriteIds(uid: string): Promise<string[]>;
  isFavourite(uid: string, id: string): Promise<boolean>;
  setFavourite(uid: string, id: string, savedAt: string | null): Promise<void>;
};
function historyPort(): HistoryPort {
  const owned = (uid: string, name: 'recipes' | 'favourites') => adminServices().db.collection('users').doc(uid).collection(name);
  return {
    recipes: async (uid, limit, before) => {
      const newest = owned(uid, 'recipes').orderBy('createdAt', 'desc');
      const snapshot = await (before ? newest.startAfter(before) : newest).limit(limit).get();
      return snapshot.docs.map(doc => ({ id: doc.id, data: doc.data() }));
    },
    recipe: async (uid, id) => (await owned(uid, 'recipes').doc(id).get()).data(),
    favouriteIds: async uid => (await owned(uid, 'favourites').orderBy('savedAt', 'desc').limit(100).get()).docs.map(doc => doc.id),
    isFavourite: async (uid, id) => (await owned(uid, 'favourites').doc(id).get()).exists,
    setFavourite: async (uid, id, savedAt) => { const ref = owned(uid, 'favourites').doc(id); if (savedAt) await ref.set({ savedAt }); else await ref.delete(); }
  };
}
const validRecipeId = (id: string) => /^[A-Za-z0-9_-]{1,128}$/.test(id);
/** Reads a stored recipe, or returns null when the record is damaged. */
function toDetail(id: string, data: Stored, favourite: boolean): RecipeDetail | null {
  const output = recipeOutput.strip().safeParse(data);
  if (!output.success || typeof data.createdAt !== 'string' || Number.isNaN(Date.parse(data.createdAt))) return null;
  const preferences = generateInput.safeParse(data.preferences);
  return { ...output.data, id, servings: Number(data.servings) || 1, language: data.language === 'ms' ? 'ms' : 'en', createdAt: data.createdAt, favourite, ...(preferences.success && { safety: describeChecks(preferences.data) }) };
}
function toSummary(id: string, data: Stored, favourite: boolean): RecipeSummary[] {
  const recipe = toDetail(id, data, favourite);
  return recipe ? [{ id, title: recipe.title, cookMinutes: recipe.cookMinutes, servings: recipe.servings, createdAt: recipe.createdAt, favourite }] : [];
}
export async function listFirebaseRecipes(uid: string, before?: string, port = historyPort()): Promise<RecipePage> {
  validUid(uid);
  const [found, favourites] = await Promise.all([port.recipes(uid, recipePageSize + 1, before), port.favouriteIds(uid)]);
  const page = found.slice(0, recipePageSize);
  return { recipes: page.flatMap(({ id, data }) => toSummary(id, data, favourites.includes(id))), older: found.length > recipePageSize ? String(page[page.length - 1].data.createdAt) : undefined };
}
export async function getFirebaseRecipe(uid: string, id: string, port = historyPort()) {
  validUid(uid); if (!validRecipeId(id)) return null;
  const [data, favourite] = await Promise.all([port.recipe(uid, id), port.isFavourite(uid, id)]);
  return data ? toDetail(id, data, favourite) : null;
}
export async function listFirebaseFavourites(uid: string, port = historyPort()) {
  validUid(uid); const ids = await port.favouriteIds(uid);
  return (await Promise.all(ids.map(async id => { const data = await port.recipe(uid, id); return data ? toSummary(id, data, true) : []; }))).flat();
}
/** Returns false when this cook has no such recipe. */
export async function setFirebaseFavourite(uid: string, id: string, favourite: boolean, port = historyPort()) {
  validUid(uid); if (!validRecipeId(id) || !await port.recipe(uid, id)) return false;
  await port.setFavourite(uid, id, favourite ? new Date().toISOString() : null); return true;
}
