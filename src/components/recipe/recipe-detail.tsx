import React from 'react';
import type { RecipeDetail as Detail } from '@/lib/recipe/schema';
import { FavouriteButton } from './favourite-button';
function SafetyNote({ safety }: { safety: Detail['safety'] }) {
  if (!safety || (safety.diet === 'none' && !safety.allergies.length)) return null;
  return <div role="note" className="safety-note"><h3>Check before you cook</h3>
    {safety.allergies.length > 0 && <p>You’re avoiding: {safety.allergies.join(', ')}. We look for these foods by name, but AI recipes can still be wrong. Check all labels.</p>}
    {safety.nameOnly.length > 0 && <p>We can only look for the exact word {safety.nameOnly.map(name => `“${name}”`).join(', ')}, not foods that contain it.</p>}
    {safety.diet === 'halal' ? <p>We look for pork, alcohol and gelatine. We can’t confirm that meat or packaged food is halal-certified.</p> : safety.diet !== 'none' && <p>We checked this recipe for foods that aren’t {safety.diet}. Packaged food can differ, so read the label.</p>}
  </div>;
}
export function RecipeDetail({ recipe }: { recipe: Detail }) {
  return <article className="recipe-result"><h2>{recipe.title}</h2><p>{recipe.story}</p><p className="recipe-meta">{recipe.cookMinutes} min · {recipe.servings} servings · ~{recipe.caloriesPerServing} kcal per serving</p>
    <FavouriteButton key={recipe.id} id={recipe.id} initial={recipe.favourite ?? false} />
    <SafetyNote safety={recipe.safety} />
    <h3>Ingredients</h3><ul className="recipe-ingredients">{recipe.ingredients.map((item, index) => <li key={index}><span>{item.name}{!item.isFromUser && <small>Basic staple</small>}{item.substitution && <small>Alternative: {item.substitution}</small>}</span><span>{item.quantity}</span></li>)}</ul>
    <h3>Method</h3><ol className="recipe-method">{recipe.steps.map((step, index) => <li key={index}>{step}</li>)}</ol>
    <h3>Chef’s notes</h3>{recipe.chefTips.map((tip, index) => <p key={index}>{tip}</p>)}
    <p className="muted">Calories are estimates. Check ingredient labels and substitutions for allergens before cooking.</p><p className="muted">Saved privately in My recipes.</p>
  </article>;
}
