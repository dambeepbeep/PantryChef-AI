import { beforeEach, expect, it, vi } from 'vitest';
const sdk = vi.hoisted(() => ({ reset: vi.fn(), signIn: vi.fn(), signOut: vi.fn() }));
vi.mock('firebase/app', () => ({ getApp: () => ({}), getApps: () => [{}], initializeApp: () => ({}) }));
vi.mock('firebase/auth', () => ({ getAuth: () => ({}), inMemoryPersistence: {}, setPersistence: async () => {}, sendPasswordResetEmail: sdk.reset, signInWithEmailAndPassword: sdk.signIn, signOut: sdk.signOut }));
import { firebaseDeleteAccount, firebaseResetPassword } from '@/lib/firebase/client';
beforeEach(() => { vi.resetAllMocks(); vi.unstubAllGlobals(); for (const key of ['API_KEY', 'PROJECT_ID', 'APP_ID']) process.env[`NEXT_PUBLIC_FIREBASE_${key}`] = 'test'; });
const failure = (code: string) => Object.assign(new Error(code), { code });
it('does not reveal whether an email has an account', async () => {
  sdk.reset.mockRejectedValueOnce(failure('auth/user-not-found')); await expect(firebaseResetPassword(' Cook@Example.com ')).resolves.toBeUndefined();
  expect(sdk.reset.mock.calls[0][1]).toBe('cook@example.com');
  sdk.reset.mockRejectedValueOnce(failure('auth/network-request-failed')); await expect(firebaseResetPassword('cook@example.com')).rejects.toThrow();
});
it('checks the password before asking the server to delete, then signs out', async () => {
  const fetch = vi.fn(async () => Response.json({ success: true })); vi.stubGlobal('fetch', fetch);
  sdk.signIn.mockRejectedValueOnce(failure('auth/invalid-credential'));
  await expect(firebaseDeleteAccount('cook@example.com', 'wrong')).rejects.toThrow('Password is incorrect.'); expect(fetch).not.toHaveBeenCalled();
  sdk.signIn.mockResolvedValueOnce({ user: { getIdToken: async () => 'fresh' } });
  await firebaseDeleteAccount('cook@example.com', 'right');
  expect(fetch).toHaveBeenCalledWith('/api/account', expect.objectContaining({ method: 'DELETE', body: JSON.stringify({ idToken: 'fresh' }) })); expect(sdk.signOut).toHaveBeenCalled();
});
