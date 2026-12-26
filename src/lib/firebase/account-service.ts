import 'server-only';
import { adminServices } from './admin';
export type AccountPort = {
  projectId: string;
  verifyIdToken(token: string): Promise<{ uid: string; aud: string; auth_time: number }>;
  deleteData(uid: string): Promise<void>;
  deleteLogin(uid: string): Promise<void>;
};
function accountPort(): AccountPort {
  const { auth, db, projectId } = adminServices();
  return {
    projectId, verifyIdToken: token => auth.verifyIdToken(token, true),
    // Includes recipes, favourites and daily counts stored beneath the profile.
    deleteData: uid => db.recursiveDelete(db.collection('users').doc(uid)),
    deleteLogin: uid => auth.deleteUser(uid)
  };
}
const invalidToken = ['auth/argument-error', 'auth/invalid-id-token', 'auth/id-token-expired', 'auth/id-token-revoked', 'auth/user-disabled'];
/** Returns false, deleting nothing, unless the token proves this person entered their password in the last five minutes. */
export async function deleteFirebaseAccount(uid: string, idToken: string, port: AccountPort = accountPort(), now = Math.floor(Date.now() / 1000)) {
  if (!uid || uid.includes('/')) throw new Error('Invalid user');
  let token;
  try { token = await port.verifyIdToken(idToken); }
  catch (error) {
    if (error && typeof error === 'object' && 'code' in error && invalidToken.includes(String(error.code))) return false;
    throw error;
  }
  if (token.uid !== uid || token.aud !== port.projectId || !Number.isFinite(token.auth_time) || now - token.auth_time > 300 || token.auth_time > now + 30) return false;
  // Data goes first: if the login then fails to delete, the person can still sign in and try again.
  await port.deleteData(uid); await port.deleteLogin(uid);
  return true;
}
