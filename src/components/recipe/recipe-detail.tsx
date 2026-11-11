import React from 'react';
import type { RecipeDetail as Detail } from '@/lib/recipe/schema';
export function RecipeDetail({ recipe }: { recipe: Detail }) {
  return <article className="recipe-result"><h2>{recipe.title}</h2><p>{recipe.story}</p><p className="recipe-meta">{recipe.cookMinutes} min · {recipe.servings} servings · ~{recipe.caloriesPerServing} kcal per serving</p>
    <h3>Ingredients</h3><ul className="recipe-ingredients">{recipe.ingredients.map((item, index) => <li key={index}><span>{item.name}{!item.isFromUser && <small>Basic staple</small>}{item.substitution && <small>Alternative: {item.substitution}</small>}</span><span>{item.quantity}</span></li>)}</ul>
    <h3>Method</h3><ol className="recipe-method">{recipe.steps.map((step, index) => <li key={index}>{step}</li>)}</ol>
    <h3>Chef’s notes</h3>{recipe.chefTips.map((tip, index) => <p key={index}>{tip}</p>)}
    <p className="muted">Calories are estimates. Check ingredient labels and substitutions for allergens before cooking.</p><p className="muted">Saved privately to your recipe history.</p>
  </article>;
}
