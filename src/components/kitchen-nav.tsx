'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
const links = [{ href: '/generate', label: 'Recipe kitchen' }, { href: '/recipes', label: 'My recipes' }, { href: '/account', label: 'Account' }];
export function KitchenNav() {
  const path = usePathname();
  return <nav aria-label="Kitchen">{links.map(({ href, label }) => <Link key={href} href={href} aria-current={path === href ? 'page' : path.startsWith(`${href}/`) ? 'true' : undefined}>{label}</Link>)}</nav>;
}
