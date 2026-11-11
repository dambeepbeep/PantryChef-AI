import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
import { AuthForm } from '@/components/auth/auth-form';
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
it('shows a recoverable server error and re-enables submission', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: 'Email or password is incorrect.' }) }));
  render(<AuthForm mode="login" />);
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'cook@example.com' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Pantry123' } });
  fireEvent.submit(screen.getByRole('button', { name: 'Sign in' }).closest('form')!);
  expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect.');
  await waitFor(() => expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled());
});
