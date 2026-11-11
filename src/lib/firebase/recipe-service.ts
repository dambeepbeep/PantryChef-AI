import 'server-only';
import { adminServices } from './admin';
import { parseRecipeOutput, type GenerateRecipeInput, type RecipeOutput } from '@/lib/recipe/schema';
function validUid(uid: string) { if (!uid || uid.includes('/') || uid.length > 128) throw new Error('Invalid user'); }
export async function saveFirebaseRecipe(uid: string, input: GenerateRecipeInput, value: RecipeOutput, port = {
  save: async (owner: string, data: object) => { const { db } = adminServices(); const ref = db.collection('users').doc(owner).collection('recipes').doc(); await ref.create(data); return ref.id; }
}) {
  validUid(uid); const output = parseRecipeOutput(value); const createdAt = new Date().toISOString();
  const id = await port.save(uid, { ...output, servings: input.servings, language: input.language, mode: input.mode, preferences: input, createdAt });
  return { ...output, id, servings: input.servings, language: input.language, createdAt };
}
export async function listRecentFirebaseRecipes(uid: string, limit = 20) {
  validUid(uid); const { db } = adminServices();
  const snapshot = await db.collection('users').doc(uid).collection('recipes').orderBy('createdAt', 'desc').limit(Math.min(20, Math.max(1, limit))).get();
  return snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
}
