'use client';
import React, { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { usingFirebase } from '@/lib/backend';
import { requestDeletion } from '@/lib/request-deletion';
export function DeleteAccountForm({ email }: { email: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    const password = String(new FormData(event.currentTarget).get('password'));
    setBusy(true); setError('');
    try {
      if (usingFirebase()) await (await import('@/lib/firebase/client')).firebaseDeleteAccount(email, password);
      else await requestDeletion({ password });
      router.replace('/login?deleted=1'); router.refresh();
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Unable to delete your account. Please try again.'); setBusy(false); }
  }
  return <form onSubmit={submit} className="auth-form" aria-busy={busy}>
    <label>Password<input name="password" type="password" autoComplete="current-password" required maxLength={72} /></label>
    {error && <p role="alert" className="error">{error}</p>}
    <button className="danger" disabled={busy} type="submit">{busy ? 'Deleting…' : 'Delete my account forever'}</button>
  </form>;
}
