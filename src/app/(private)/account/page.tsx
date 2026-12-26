import Link from 'next/link';
import { requireUser } from '@/lib/session';
import { DeleteAccountForm } from '@/components/auth/delete-account-form';
export const metadata = { title: 'Account | PantryChef AI' };
export default async function AccountPage() {
  const user = await requireUser();
  return <><h1>Account</h1>
    <section className="panel account-panel prose" aria-labelledby="details"><h2 id="details">Your details</h2><p>{user.displayName}<br />{user.email}</p><p>To change your password, <Link href="/forgot-password">ask for a reset link</Link>. You can also read our <Link href="/privacy">privacy note</Link>.</p></section>
    <section className="panel account-panel prose" aria-labelledby="delete"><h2 id="delete">Delete your account</h2><p>This removes your account, recipes and favourites. It can’t be undone. Enter your password to confirm.</p><DeleteAccountForm email={user.email} /></section></>;
}
