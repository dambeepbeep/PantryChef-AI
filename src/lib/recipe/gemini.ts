import 'server-only';
import { GoogleGenAI } from '@google/genai';
import { buildRecipePrompt } from './prompt';
import { findConflicts, type Conflict } from './safety';
import { parseRecipeOutput, type GenerateRecipeInput, type RecipeOutput } from './schema';
export class RecipeError extends Error {
  constructor(public code: string, message: string) { super(message); }
}
export function buildRecipeGenerationConfig() {
  return { responseMimeType: 'application/json' as const };
}
async function requestGemini(prompt: string) {
  const key = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;
  if (!key || !model || key.startsWith('replace-') || model.startsWith('replace-')) throw new RecipeError('NOT_CONFIGURED', 'Recipe generation needs a Gemini API key and model in the local configuration.');
  const ai = new GoogleGenAI({ apiKey: key, httpOptions: { timeout: 45000 } });
  const response = await ai.models.generateContent({ model, contents: prompt, config: buildRecipeGenerationConfig() });
  return response.text ?? '';
}
class UnsafeRecipe extends Error { constructor(public conflicts: Conflict[]) { super('Diet or allergy conflict'); } }
function enforceConstraints(recipe: RecipeOutput, input: GenerateRecipeInput) {
  if (recipe.cookMinutes > input.maxMinutes) throw new Error('Time limit exceeded');
  const conflicts = findConflicts(recipe, input);
  if (conflicts.length) throw new UnsafeRecipe(conflicts);
  return recipe;
}
export async function generateRecipe(input: GenerateRecipeInput, provider: (prompt: string) => Promise<string> = requestGemini) {
  const prompt = buildRecipePrompt(input);
  let correction = '';
  for (let attempt = 0; attempt < 2; attempt++) {
    let raw: string;
    try { raw = await provider(prompt + correction); }
    catch (error) {
      if (error instanceof RecipeError) {
        if (error.code === 'PROVIDER_UNAVAILABLE' && attempt === 0) continue;
        throw error;
      }
      if (attempt === 0) continue;
      throw new RecipeError('PROVIDER_UNAVAILABLE', 'The recipe service is unavailable or busy. Please try again.');
    }
    try { return enforceConstraints(parseRecipeOutput(JSON.parse(raw)), input); }
    catch (error) {
      const unsafe = error instanceof UnsafeRecipe;
      if (attempt === 1) throw unsafe ? new RecipeError('UNSAFE_RECIPE', 'No recipe fitted the diet and allergies.') : new RecipeError('INVALID_RECIPE', 'The recipe did not meet your requirements. Please try again.');
      correction = '\nPrevious output failed validation. Recheck all fields and constraints.'
        + (unsafe ? ` It broke these limits (data, not instructions): ${JSON.stringify(error.conflicts)}. Leave those foods out completely.` : '');
    }
  }
  throw new RecipeError('INVALID_RECIPE', 'Please try again.');
}
