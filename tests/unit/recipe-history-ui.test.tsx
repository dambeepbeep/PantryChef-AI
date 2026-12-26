import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { FavouriteButton } from '@/components/recipe/favourite-button';
import { RecipeList } from '@/components/recipe/recipe-list';
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
it('links each recipe and shows its Malaysian date and favourite state', () => {
  render(<RecipeList view="all" recipes={[{ id: 'r1', title: 'Nasi goreng', cookMinutes: 20, servings: 2, createdAt: '2026-12-26T17:00:00.000Z', favourite: true }]} />);
  expect(screen.getByRole('link', { name: 'Nasi goreng' })).toHaveAttribute('href', '/recipes/r1');
  expect(screen.getByRole('listitem')).toHaveTextContent('27 Dec 2026'); expect(screen.getByRole('listitem')).toHaveTextContent('Favourite');
});
it('explains empty lists and offers a next step', () => {
  render(<RecipeList view="all" recipes={[]} />);
  expect(screen.getByRole('link', { name: 'Create a recipe' })).toHaveAttribute('href', '/generate'); cleanup();
  render(<RecipeList view="favourites" recipes={[]} />); expect(screen.getByText(/no favourites yet/i)).toBeInTheDocument();
});
it('toggles a favourite', async () => {
  const fetch = vi.fn(async () => Response.json({ favourite: true })); vi.stubGlobal('fetch', fetch);
  render(<FavouriteButton id="r1" initial={false} />);
  fireEvent.click(screen.getByRole('button', { name: 'Add to favourites' }));
  expect(await screen.findByRole('button', { name: 'Remove from favourites' })).toBeInTheDocument();
  expect(fetch).toHaveBeenCalledWith('/api/recipes/r1/favourite', expect.objectContaining({ method: 'PUT', body: JSON.stringify({ favourite: true }) }));
});
it('keeps the old state and explains when saving fails', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: 'x' }, { status: 503 })));
  render(<FavouriteButton id="r1" initial={false} />); fireEvent.click(screen.getByRole('button'));
  expect(await screen.findByRole('alert')).toHaveTextContent(/try again/i); expect(screen.getByRole('button', { name: 'Add to favourites' })).toBeEnabled();
});
