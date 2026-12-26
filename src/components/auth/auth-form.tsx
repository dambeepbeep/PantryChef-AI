'use client';
import React, { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { usingFirebase } from '@/lib/backend';
export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const register = mode === 'register';
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true); setError('');
    try {
      if (usingFirebase()) {
        const { firebaseSignIn } = await import('@/lib/firebase/client');
        await firebaseSignIn(mode, values);
        router.push('/generate'); router.refresh(); return;
      }
      const response = await fetch(`/api/auth/${mode}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values) });
      const data = await response.json();
      if (!response.ok) { setError(data.error ?? 'Please try again.'); return; }
      router.push('/generate'); router.refresh();
    } catch { setError('Unable to sign in. Check your details and try again. If account creation was interrupted, try Sign in.'); }
    finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="auth-form" aria-busy={busy}>
    {register && <label>Display name<input name="displayName" autoComplete="nickname" required maxLength={80} /></label>}
    <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
    <label>Password<input name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} required minLength={8} maxLength={72} aria-describedby="password-help" /></label>
    <p id="password-help" className="muted">Use at least 8 characters.</p>
    {register && <label className="check"><input name="adult" type="checkbox" required /> I’m 18 or older</label>}
    {error && <p role="alert" className="error">{error}</p>}
    <button disabled={busy} type="submit">{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</button>
    {register ? <p className="muted">Before you join, read our <Link href="/privacy">privacy note</Link>.</p> : <p><Link href="/forgot-password">Forgot your password?</Link></p>}
    <p className="muted">{register ? 'Already have an account? ' : 'New to PantryChef? '}<Link href={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create an account'}</Link></p>
  </form>;
}
