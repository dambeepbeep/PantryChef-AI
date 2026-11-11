import 'server-only';
import { GoogleGenAI, Type } from '@google/genai';
import { buildRecipePrompt } from './prompt';
import { parseRecipeOutput, type GenerateRecipeInput, type RecipeOutput } from './schema';
export class RecipeError extends Error {
  constructor(public code: string, message: string) { super(message); }
}
const string = { type: Type.STRING };
const responseSchema = { type: Type.OBJECT, required: ['title', 'story', 'cookMinutes', 'caloriesPerServing', 'ingredients', 'steps', 'chefTips'], properties: {
  title: string, story: string, cookMinutes: { type: Type.INTEGER }, caloriesPerServing: { type: Type.INTEGER },
  ingredients: { type: Type.ARRAY, items: { type: Type.OBJECT, required: ['name', 'quantity', 'isFromUser'], properties: { name: string, quantity: string, substitution: string, isFromUser: { type: Type.BOOLEAN } } } },
  steps: { type: Type.ARRAY, items: string }, chefTips: { type: Type.ARRAY, items: string }
} };
async function requestGemini(prompt: string) {
  const key = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;
  if (!key || !model || key.startsWith('replace-') || model.startsWith('replace-')) throw new RecipeError('NOT_CONFIGURED', 'Recipe generation needs a Gemini API key and model in the local configuration.');
  const ai = new GoogleGenAI({ apiKey: key, httpOptions: { timeout: 45000 } });
  const response = await ai.models.generateContent({ model, contents: prompt, config: { responseMimeType: 'application/json', responseSchema } });
  return response.text ?? '';
}
function enforceConstraints(recipe: RecipeOutput, input: GenerateRecipeInput) {
  if (recipe.cookMinutes > input.maxMinutes) throw new Error('Time limit exceeded');
  const content = JSON.stringify(recipe).toLowerCase();
  if (input.allergies.some(allergen => content.includes(allergen.toLowerCase()))) throw new Error('Allergen detected');
  // This literal-name check is a second guard, not a comprehensive allergy classifier.
  return recipe;
}
export async function generateRecipe(input: GenerateRecipeInput, provider: (prompt: string) => Promise<string> = requestGemini) {
  const prompt = buildRecipePrompt(input);
  for (let attempt = 0; attempt < 2; attempt++) {
    let raw: string;
    try { raw = await provider(prompt + (attempt ? '\nPrevious output failed validation. Recheck all fields and constraints.' : '')); }
    catch (error) {
      if (error instanceof RecipeError) throw error;
      throw new RecipeError('PROVIDER_UNAVAILABLE', 'The recipe service is unavailable or busy. Please try again.');
    }
    try { return enforceConstraints(parseRecipeOutput(JSON.parse(raw)), input); }
    catch { if (attempt === 1) throw new RecipeError('INVALID_RECIPE', 'The recipe did not meet your requirements. Please try again.'); }
  }
  throw new RecipeError('INVALID_RECIPE', 'Please try again.');
}
