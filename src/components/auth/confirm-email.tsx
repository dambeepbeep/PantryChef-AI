'use client';
import React, { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
/** Shown instead of the recipe form until the person opens the link in their confirmation email. */
export function ConfirmEmail({ email }: { email: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    const password = String(new FormData(event.currentTarget).get('password'));
    setBusy(true); setError(''); setSent(false);
    try {
      const { firebaseResendVerification } = await import('@/lib/firebase/client');
      if (await firebaseResendVerification(email, password) === 'confirmed') router.refresh(); else setSent(true);
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Unable to send the email. Please try again.'); }
    finally { setBusy(false); }
  }
  return <section className="panel account-panel prose" aria-labelledby="confirm"><h2 id="confirm">Confirm your email</h2>
    <p>Before your first recipe, open the link we email to <strong>{email}</strong>. Check your spam folder too.</p>
    <button type="button" onClick={() => router.refresh()}>I’ve confirmed my email</button>
    <h3>Need a new link?</h3><p className="muted">Enter your password and we’ll send another. If the address is wrong, delete this account and sign up again.</p>
    <form onSubmit={submit} className="auth-form" aria-busy={busy}>
      <label>Password<input name="password" type="password" autoComplete="current-password" required maxLength={72} /></label>
      {error && <p role="alert" className="error">{error}</p>}{sent && <p role="status">A new link has been sent.</p>}
      <button className="secondary" disabled={busy} type="submit">{busy ? 'Please wait…' : 'Send a new link'}</button>
    </form></section>;
}
