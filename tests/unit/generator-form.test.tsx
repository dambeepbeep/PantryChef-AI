import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { GeneratorForm } from '@/components/generator/generator-form';
afterEach(cleanup);
it('splits comma-separated ingredients into individual unique tags on Add and Enter', () => {
  render(<GeneratorForm />);
  const field = screen.getByLabelText('Ingredient');
  fireEvent.change(field, { target: { value: 'rice,egg,bread' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add' }));
  for (const tag of ['rice', 'egg', 'bread']) expect(screen.getByRole('button', { name: `Remove ${tag}` })).toBeInTheDocument();
  fireEvent.change(field, { target: { value: ' Rice, , spinach,egg, ' } });
  fireEvent.keyDown(field, { key: 'Enter' });
  expect(screen.getAllByRole('button', { name: 'Remove rice' })).toHaveLength(1);
  expect(screen.getByRole('button', { name: 'Remove spinach' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Remove rice,egg,bread' })).toBeNull();
});
it('adds normalized tags on Enter without duplicates and removes them', () => {
  render(<GeneratorForm />);
  const field = screen.getByLabelText('Ingredient');
  for (const value of [' Rice ', 'rice']) { fireEvent.change(field, { target: { value } }); fireEvent.keyDown(field, { key: 'Enter' }); }
  expect(screen.getAllByRole('button', { name: 'Remove rice' })).toHaveLength(1);
  fireEvent.click(screen.getByRole('button', { name: 'Remove rice' }));
  expect(screen.queryByRole('button', { name: 'Remove rice' })).toBeNull();
});
