import Link from 'next/link';
import { ForgotPasswordForm } from '@/components/auth/forgot-password-form';
export const metadata = { title: 'Reset your password | PantryChef AI' };
export default function ForgotPassword() {
  return <main className="canvas"><Link href="/" className="wordmark">PantryChef AI</Link><section className="panel account-panel prose"><h1>Reset your password</h1><p className="muted">We’ll email you a link to choose a new one.</p><ForgotPasswordForm /></section></main>;
}
