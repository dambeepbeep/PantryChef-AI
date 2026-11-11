import Link from 'next/link';
import { AuthForm } from './auth-form';
export function AuthScreen({ mode }: { mode: 'login' | 'register' }) {
  return <main className="auth-shell"><div className="auth-intro">
    <Link href="/" className="wordmark">PantryChef AI</Link>
    <div><h1>{mode === 'login' ? 'Your kitchen, remembered.' : 'Make room for good food.'}</h1><p>Turn what you have into something worth cooking. Keep your pantry, recipes and favourites together.</p></div>
    <p className="muted">Your ingredients. Your recipes. Your own kitchen.</p>
  </div><section className="auth-panel" aria-label={mode === 'login' ? 'Sign in' : 'Create account'}><h2>{mode === 'login' ? 'Sign in' : 'Create your account'}</h2><p className="muted">{mode === 'login' ? 'Pick up where your kitchen left off.' : 'A little less waste. A lot more dinner.'}</p><AuthForm mode={mode} /></section></main>;
}
