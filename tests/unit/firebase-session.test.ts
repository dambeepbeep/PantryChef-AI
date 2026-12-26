// @vitest-environment node
import { expect, it, vi } from 'vitest';
vi.mock('@/lib/firebase/admin', () => ({ firebasePort: () => { throw new Error('No live Firebase in tests'); } }));
import { exchangeSession, readFirebaseSession } from '@/lib/firebase/session-service';
function port() {
  const profiles = new Map();
  return { profiles, projectId: 'pantrychef-ai-e4428', verifyIdToken: async () => ({ uid: 'cook-a', aud: 'pantrychef-ai-e4428', auth_time: 1000 }), getUser: async () => ({ uid: 'cook-a', email: 'cook@example.com', displayName: 'Cook' }), createSessionCookie: async () => 'signed-cookie', verifySessionCookie: async () => ({ uid: 'cook-a' }), readProfile: async (uid: string) => profiles.get(uid) ?? null, ensureProfile: async (uid: string, value: unknown) => { if (!profiles.has(uid)) profiles.set(uid, value); } };
}
it('provisions only the verified identity and accepts recent login', async () => {
  const deps = port();
  expect(await exchangeSession('id-token', deps, 1100)).toBe('signed-cookie');
  expect(deps.profiles.get('cook-a')).toMatchObject({ id: 'cook-a', email: 'cook@example.com', displayName: 'Cook' });
  expect(await readFirebaseSession('signed-cookie', deps)).toMatchObject({ id: 'cook-a' });
});
it('rejects stale login and wrong projects before creating a session', async () => {
  await expect(exchangeSession('token', port(), 1400)).rejects.toThrow();
  const deps = port(); deps.verifyIdToken = async () => ({ uid: 'cook-a', aud: 'other', auth_time: 1000 });
  await expect(exchangeSession('token', deps, 1100)).rejects.toThrow();
});
it('rejects revoked sessions but propagates infrastructure failures for retry', async () => {
  const deps = port();
  deps.verifySessionCookie = async () => { throw Object.assign(new Error(), { code: 'auth/session-cookie-revoked' }); };
  expect(await readFirebaseSession('revoked', deps)).toBeNull();
  deps.verifySessionCookie = async () => { throw new Error('network'); };
  await expect(readFirebaseSession('token', deps)).rejects.toThrow();
});
it('reports whether the email is confirmed from the live account, assuming not', async () => {
  const deps = port(); await exchangeSession('id-token', deps, 1100);
  expect(await readFirebaseSession('signed-cookie', deps)).toMatchObject({ emailVerified: false });
  deps.getUser = async () => ({ uid: 'cook-a', email: 'cook@example.com', displayName: 'Cook', emailVerified: true });
  expect(await readFirebaseSession('signed-cookie', deps)).toMatchObject({ emailVerified: true });
});
it('allows retry after profile provisioning fails without deleting the account', async () => {
  const deps = port(); const ensure = deps.ensureProfile;
  deps.ensureProfile = async () => { throw new Error('offline'); };
  await expect(exchangeSession('token', deps, 1100)).rejects.toThrow();
  deps.ensureProfile = ensure;
  expect(await exchangeSession('token', deps, 1100)).toBe('signed-cookie');
});
