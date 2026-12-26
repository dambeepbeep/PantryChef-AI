import { GeneratorForm } from '@/components/generator/generator-form';
import { ConfirmEmail } from '@/components/auth/confirm-email';
import { requireUser } from '@/lib/session';
export default async function GeneratePage() {
  const user = await requireUser();
  return <><h1>Your recipe kitchen</h1><p className="muted">What you have becomes what’s for dinner.</p>{user.emailVerified ? <GeneratorForm /> : <ConfirmEmail email={user.email} />}</>;
}
