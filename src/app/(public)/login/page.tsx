import { AuthScreen } from '@/components/auth/auth-screen';
export default async function Login({ searchParams }: { searchParams: Promise<{ deleted?: string | string[] }> }) {
  return <AuthScreen mode="login" notice={(await searchParams).deleted === '1' ? 'Your account and recipes have been deleted.' : undefined} />;
}
