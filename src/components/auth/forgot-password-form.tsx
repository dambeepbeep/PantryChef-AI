'use client';
import React, { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { usingFirebase } from '@/lib/backend';
export function ForgotPasswordForm() {
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState('');
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    const email = String(new FormData(event.currentTarget).get('email'));
    setBusy(true); setError(''); setSent('');
    try { const { firebaseResetPassword } = await import('@/lib/firebase/client'); await firebaseResetPassword(email); setSent(email); }
    catch { setError('Unable to send the email. Check the address and try again in a few minutes.'); }
    finally { setBusy(false); }
  }
  if (!usingFirebase()) return <><p>Password reset by email isn’t available when the app runs on a local database.</p><p><Link href="/login">Back to sign in</Link></p></>;
  return <form onSubmit={submit} className="auth-form" aria-busy={busy}>
    <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
    {error && <p role="alert" className="error">{error}</p>}
    {sent && <p role="status">If {sent} has an account, a reset link is on its way. Check your spam folder too.</p>}
    <button disabled={busy} type="submit">{busy ? 'Please wait…' : 'Email me a reset link'}</button>
    <p><Link href="/login">Back to sign in</Link></p>
  </form>;
}
