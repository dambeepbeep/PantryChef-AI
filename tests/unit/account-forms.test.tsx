import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ replace: vi.fn(), reset: vi.fn(), firebase: true }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), replace: mocks.replace, refresh: vi.fn() }) }));
vi.mock('@/lib/backend', () => ({ usingFirebase: () => mocks.firebase }));
vi.mock('@/lib/firebase/client', () => ({ firebaseResetPassword: mocks.reset }));
import { AuthForm } from '@/components/auth/auth-form';
import { DeleteAccountForm } from '@/components/auth/delete-account-form';
import { ForgotPasswordForm } from '@/components/auth/forgot-password-form';
beforeEach(() => { vi.resetAllMocks(); mocks.firebase = true; }); afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
it('confirms a reset request without saying whether the account exists', async () => {
  render(<ForgotPasswordForm />); type('Email', 'cook@example.com'); fireEvent.submit(screen.getByLabelText('Email').closest('form')!);
  expect(await screen.findByRole('status')).toHaveTextContent(/if .* has an account/i); expect(mocks.reset).toHaveBeenCalledWith('cook@example.com');
});
it('explains when a reset email could not be requested', async () => {
  mocks.reset.mockRejectedValueOnce(new Error()); render(<ForgotPasswordForm />); type('Email', 'cook@example.com'); fireEvent.submit(screen.getByLabelText('Email').closest('form')!);
  expect(await screen.findByRole('alert')).toHaveTextContent(/try again/i);
});
it('offers a reset link on sign-in only', () => {
  render(<AuthForm mode="login" />); expect(screen.getByRole('link', { name: 'Forgot your password?' })).toHaveAttribute('href', '/forgot-password'); cleanup();
  render(<AuthForm mode="register" />); expect(screen.queryByRole('link', { name: 'Forgot your password?' })).toBeNull();
});
it('links the privacy note before someone creates an account', () => {
  render(<AuthForm mode="register" />); expect(screen.getByRole('link', { name: /privacy/i })).toHaveAttribute('href', '/privacy');
});
it('asks new people, but not returning ones, to confirm they are 18 or older', () => {
  render(<AuthForm mode="register" />); const box = screen.getByRole('checkbox', { name: /18 or older/i });
  expect(box).toBeRequired(); expect(box).not.toBeChecked(); cleanup();
  render(<AuthForm mode="login" />); expect(screen.queryByRole('checkbox')).toBeNull();
});
it('deletes with the password, and shows the reason when refused', async () => {
  mocks.firebase = false; const fetch = vi.fn(async () => Response.json({ error: 'Password is incorrect.' }, { status: 403 })); vi.stubGlobal('fetch', fetch);
  render(<DeleteAccountForm email="cook@example.com" />); type('Password', 'wrong-one'); fireEvent.submit(screen.getByLabelText('Password').closest('form')!);
  expect(await screen.findByRole('alert')).toHaveTextContent('Password is incorrect.'); expect(mocks.replace).not.toHaveBeenCalled();
  fetch.mockResolvedValueOnce(Response.json({ success: true })); fireEvent.submit(screen.getByLabelText('Password').closest('form')!);
  await vi.waitFor(() => expect(mocks.replace).toHaveBeenCalledWith('/login?deleted=1'));
});
