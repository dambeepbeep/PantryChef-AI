import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { RecipeDetail } from '@/components/recipe/recipe-detail';
afterEach(cleanup);
const recipe = { id: 'r1', servings: 2, language: 'en', createdAt: '2026-12-26T00:00:00Z', title: 'Rice', story: 'Supper.', cookMinutes: 10, caloriesPerServing: 200, ingredients: [{ name: 'rice', quantity: '1 cup', isFromUser: true }], steps: ['Cook.'], chefTips: ['Serve.'] };
it('warns about allergies and names the ones it cannot check closely', () => {
  render(<RecipeDetail recipe={{ ...recipe, safety: { diet: 'none', allergies: ['peanuts', 'kiwi'], nameOnly: ['kiwi'] } }} />);
  const note = screen.getByRole('note');
  expect(note).toHaveTextContent('peanuts, kiwi'); expect(note).toHaveTextContent(/only.*“kiwi”/i); expect(note).toHaveTextContent(/labels/i);
});
it('says halal certification is not confirmed', () => {
  render(<RecipeDetail recipe={{ ...recipe, safety: { diet: 'halal', allergies: [], nameOnly: [] } }} />);
  expect(screen.getByRole('note')).toHaveTextContent(/halal-certified/i);
});
it('shows no warning box when no limits were set', () => {
  render(<RecipeDetail recipe={{ ...recipe, safety: { diet: 'none', allergies: [], nameOnly: [] } }} />);
  expect(screen.queryByRole('note')).toBeNull();
});
