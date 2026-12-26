// @vitest-environment node
import { expect, it, vi } from 'vitest';
vi.mock('@/lib/firebase/admin', () => ({ adminServices: () => { throw new Error('No live Firebase in tests'); } }));
import { deleteFirebaseAccount } from '@/lib/firebase/account-service';
function port(token = { uid: 'cook-a', aud: 'project', auth_time: 1000 }) {
  const steps: string[] = [];
  return { steps, projectId: 'project', verifyIdToken: async () => token, deleteData: async (uid: string) => { steps.push(`data ${uid}`); }, deleteLogin: async (uid: string) => { steps.push(`login ${uid}`); } };
}
it('removes the data and then the login after a fresh password check', async () => {
  const deps = port(); expect(await deleteFirebaseAccount('cook-a', 'token', deps, 1100)).toBe(true);
  expect(deps.steps).toEqual(['data cook-a', 'login cook-a']);
});
it.each([
  ['another account', { uid: 'cook-b', aud: 'project', auth_time: 1000 }, 1100], ['another project', { uid: 'cook-a', aud: 'other', auth_time: 1000 }, 1100],
  ['an old sign-in', { uid: 'cook-a', aud: 'project', auth_time: 1000 }, 1400]
])('deletes nothing for a token from %s', async (_label, token, now) => {
  const deps = port(token); expect(await deleteFirebaseAccount('cook-a', 'token', deps, now)).toBe(false); expect(deps.steps).toEqual([]);
});
it('keeps the login when removing data fails, so the person can retry', async () => {
  const deps = port(); deps.deleteData = async () => { throw new Error('offline'); };
  await expect(deleteFirebaseAccount('cook-a', 'token', deps, 1100)).rejects.toThrow(); expect(deps.steps).toEqual([]);
});
it('treats an invalid token as unconfirmed but an outage as an error', async () => {
  const deps = port(); const fail = (code: string) => { deps.verifyIdToken = async () => { throw Object.assign(new Error(), { code }); }; };
  fail('auth/argument-error'); expect(await deleteFirebaseAccount('cook-a', 'token', deps, 1100)).toBe(false);
  fail('app/network-error'); await expect(deleteFirebaseAccount('cook-a', 'token', deps, 1100)).rejects.toThrow();
});
