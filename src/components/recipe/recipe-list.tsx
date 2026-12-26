import React from 'react';
import Link from 'next/link';
import type { RecipeSummary } from '@/lib/recipe/schema';
const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kuala_Lumpur' });
export function RecipeList({ recipes, view }: { recipes: RecipeSummary[]; view: 'all' | 'favourites' }) {
  if (!recipes.length) return <div className="panel">{view === 'favourites'
    ? <><h2>No favourites yet</h2><p>Open a recipe and choose “Add to favourites” to keep it here.</p></>
    : <><h2>No recipes here yet</h2><p>Every recipe you create is saved here.</p><Link href="/generate">Create a recipe</Link></>}</div>;
  return <ul className="recipe-list">{recipes.map(recipe => <li key={recipe.id}><Link href={`/recipes/${recipe.id}`}>{recipe.title}</Link><span className="muted">{date.format(new Date(recipe.createdAt))} · {recipe.cookMinutes} min · {recipe.servings} servings{recipe.favourite && ' · Favourite'}</span></li>)}</ul>;
}
