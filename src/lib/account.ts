import 'server-only';
import { usingFirebase } from './backend';
/** Deletes the account and everything saved in it. Returns false when the password check does not pass. */
export async function deleteAccount(user: { id: number | string; email: string }, body: unknown): Promise<boolean> {
  const { password, idToken } = (body && typeof body === 'object' ? body : {}) as { password?: unknown; idToken?: unknown };
  if (usingFirebase()) {
    if (typeof user.id !== 'string') throw new Error('Invalid Firebase identity');
    if (typeof idToken !== 'string' || idToken.length > 20000) return false;
    const { deleteFirebaseAccount } = await import('./firebase/account-service');
    return deleteFirebaseAccount(user.id, idToken);
  }
  if (typeof password !== 'string') return false;
  const { verifyCredentials } = await import('./auth');
  const verified = await verifyCredentials(user.email, password);
  if (!verified || verified.id !== user.id) return false;
  const { prisma } = await import('./db');
  await prisma.user.delete({ where: { id: verified.id } });
  return true;
}
