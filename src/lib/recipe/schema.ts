import { z } from 'zod';
import type { SafetyChecks } from './safety';
const text = z.string().trim().min(1).max(300);
export function normalizeIngredients(values: string[]) {
  return [...new Set(values.flatMap(value => value.split(',')).map(value => value.trim().toLowerCase()).filter(Boolean))];
}
export const generateInput = z.object({
  ingredients: z.array(text.max(80)).min(1).max(30).transform(normalizeIngredients).refine(v => v.length > 0 && v.length <= 30),
  diet: z.enum(['none', 'vegetarian', 'vegan', 'halal', 'gluten-free']).default('none'),
  allergies: z.array(text.max(80)).max(20).default([]).transform(normalizeIngredients).refine(v => v.length <= 20),
  maxMinutes: z.number().int().min(5).max(180).default(30),
  servings: z.number().int().min(1).max(12).default(2),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('easy'),
  language: z.enum(['en', 'ms']).default('en'),
  mode: z.enum(['standard', 'surprise']).default('standard')
});
export const recipeOutput = z.object({
  title: text.max(120), story: text.max(1000), cookMinutes: z.number().int().positive().max(180),
  caloriesPerServing: z.number().int().positive().max(10000),
  ingredients: z.array(z.object({ name: text.max(80), quantity: text.max(100), substitution: text.optional(), isFromUser: z.boolean() }).strict()).min(1).max(40),
  steps: z.array(text.max(2000)).min(1).max(30), chefTips: z.array(text.max(1000)).min(1).max(10)
}).strict();
export type GenerateRecipeInput = z.infer<typeof generateInput>;
export type RecipeOutput = z.infer<typeof recipeOutput>;
export function parseRecipeOutput(value: unknown) { return recipeOutput.parse(value); }
export type RecipeDetail = RecipeOutput & { id: number | string; servings: number; language: string; createdAt: string; safety?: SafetyChecks; favourite?: boolean };
export type RecipeSummary = { id: number | string; title: string; cookMinutes: number; servings: number; createdAt: string; favourite: boolean };
export type RecipePage = { recipes: RecipeSummary[]; older?: string };
export const recipePageSize = 20;
