'use client';
import React, { useState, type FormEvent } from 'react';
import { normalizeIngredients, type RecipeDetail as Detail } from '@/lib/recipe/schema';
import { RecipeDetail } from '@/components/recipe/recipe-detail';
export function GeneratorForm() {
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [ingredient, setIngredient] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [recipe, setRecipe] = useState<Detail | null>(null);
  function addIngredient() {
    setIngredients(previous => normalizeIngredients([...previous, ingredient]).slice(0, 30)); setIngredient('');
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    const tags = normalizeIngredients([...ingredients, ingredient]);
    if (!tags.length) { setError('Add at least one ingredient.'); return; }
    const data = new FormData(event.currentTarget);
    setIngredients(tags); setIngredient(''); setBusy(true); setError('');
    try {
      const response = await fetch('/api/recipes/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ingredients: tags, allergies: String(data.get('allergies')).split(',').map(v => v.trim()).filter(Boolean), diet: data.get('diet'), maxMinutes: Number(data.get('maxMinutes')), servings: Number(data.get('servings')), difficulty: data.get('difficulty'), language: data.get('language'), mode: 'standard' }) });
      const result = await response.json();
      if (!response.ok) { setError(result.error ?? 'Please try again.'); return; }
      setRecipe(result);
    } catch { setError('Unable to connect. Your ingredients are still here. Please try again.'); }
    finally { setBusy(false); }
  }
  return <div className="kitchen-grid"><form className="generator panel" onSubmit={submit} aria-busy={busy}>
    <h2>What’s in your kitchen?</h2><p className="muted">Start with what you have. We’ll bring the recipe.</p>
    <fieldset disabled={busy}><label htmlFor="ingredient">Ingredient</label><div className="ingredient-entry"><input id="ingredient" value={ingredient} maxLength={80} onChange={e => setIngredient(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addIngredient(); } }} placeholder="e.g. rice, eggs, spinach" /><button type="button" className="secondary" onClick={addIngredient}>Add</button></div>
    <div className="ingredient-tags" aria-label="Added ingredients">{ingredients.map(tag => <button className="ingredient-tag" type="button" key={tag} onClick={() => setIngredients(previous => previous.filter(value => value !== tag))} aria-label={`Remove ${tag}`}>{tag} <span aria-hidden="true">×</span></button>)}</div>
    <div className="preference-grid"><label>Diet<select name="diet"><option value="none">No preference</option><option value="vegetarian">Vegetarian</option><option value="vegan">Vegan</option><option value="halal">Halal</option><option value="gluten-free">Gluten-free</option></select></label>
    <label>Total time<select name="maxMinutes" defaultValue="30">{[15, 30, 45, 60, 90].map(n => <option value={n} key={n}>{n} minutes</option>)}</select></label>
    <label>Servings<input name="servings" type="number" min="1" max="12" defaultValue="2" required /></label>
    <label>Difficulty<select name="difficulty"><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></label>
    <label className="span-all">Allergies<input name="allergies" maxLength={500} placeholder="e.g. peanuts, shellfish" aria-describedby="allergy-help" /></label><p id="allergy-help" className="muted span-all">Separate allergies with commas. Check every recipe before cooking.</p>
    <label className="span-all">Recipe language<select name="language"><option value="en">English</option><option value="ms">Bahasa Melayu</option></select></label></div></fieldset>
    {error && <p role="alert" className="error">{error}</p>}<button type="submit" disabled={busy}>{busy ? 'Creating your recipe…' : 'Create recipe'}</button>{busy && <p role="status" className="generation-status">Finding a meal for your ingredients…</p>}
  </form><section className="panel recipe-panel" aria-label="Your recipe" aria-live="polite">{recipe ? <RecipeDetail recipe={recipe} /> : <><h2>Your next meal</h2><p>Your recipe will appear here, with ingredients, cooking steps and chef’s notes.</p><div className="kitchen-note"><h3>Good food starts here</h3><p>A few ingredients are enough. Add what’s on your shelf, set your time, and make it dinner.</p></div><p className="muted">Every recipe you create is saved privately.</p></>}</section></div>;
}
