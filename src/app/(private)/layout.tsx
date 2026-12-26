import type { ReactNode } from 'react';
import Link from 'next/link';
import { KitchenNav } from '@/components/kitchen-nav';
import { requireUser } from '@/lib/session';
import { LogoutButton } from '@/components/auth/logout-button';
export default async function PrivateLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  return <div className="workspace"><aside><Link className="wordmark" href="/generate">PantryChef AI</Link><p className="muted">{user.displayName}’s kitchen</p><KitchenNav /><LogoutButton /></aside><main className="canvas">{children}</main></div>;
}
