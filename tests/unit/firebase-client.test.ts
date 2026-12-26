import { beforeEach, expect, it, vi } from 'vitest';
const sdk = vi.hoisted(() => ({ reset: vi.fn(), signIn: vi.fn(), signOut: vi.fn(), create: vi.fn(), verify: vi.fn() }));
vi.mock('firebase/app', () => ({ getApp: () => ({}), getApps: () => [{}], initializeApp: () => ({}) }));
vi.mock('firebase/auth', () => ({ getAuth: () => ({}), inMemoryPersistence: {}, setPersistence: async () => {}, sendPasswordResetEmail: sdk.reset, signInWithEmailAndPassword: sdk.signIn, signOut: sdk.signOut, createUserWithEmailAndPassword: sdk.create, updateProfile: async () => {}, sendEmailVerification: sdk.verify }));
import { firebaseDeleteAccount, firebaseResendVerification, firebaseResetPassword, firebaseSignIn } from '@/lib/firebase/client';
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
const signUp = { email: 'cook@example.com', password: 'Pantry123', displayName: 'Cook' };
it('sends a confirmation email to new people only, and still signs them up if sending fails', async () => {
  const user = { getIdToken: async () => 'fresh' }; const fetch = vi.fn(async () => Response.json({ csrfToken: 'csrf' })); vi.stubGlobal('fetch', fetch);
  sdk.create.mockResolvedValue({ user }); sdk.signIn.mockResolvedValue({ user });
  await firebaseSignIn('register', signUp); expect(sdk.verify).toHaveBeenCalledWith(user);
  sdk.verify.mockRejectedValueOnce(failure('auth/too-many-requests')); fetch.mockClear();
  await firebaseSignIn('register', signUp); expect(fetch).toHaveBeenCalledWith('/api/auth/session', expect.anything());
  sdk.verify.mockClear(); await firebaseSignIn('login', signUp); expect(sdk.verify).not.toHaveBeenCalled();
});
it('resends the confirmation only after a correct password, and not when already confirmed', async () => {
  sdk.signIn.mockRejectedValueOnce(failure('auth/invalid-credential'));
  await expect(firebaseResendVerification('cook@example.com', 'wrong')).rejects.toThrow('Password is incorrect.'); expect(sdk.verify).not.toHaveBeenCalled();
  sdk.signIn.mockResolvedValueOnce({ user: { emailVerified: false } }); expect(await firebaseResendVerification('cook@example.com', 'right')).toBe('sent'); expect(sdk.verify).toHaveBeenCalledTimes(1);
  sdk.signIn.mockResolvedValueOnce({ user: { emailVerified: true } }); expect(await firebaseResendVerification('cook@example.com', 'right')).toBe('confirmed'); expect(sdk.verify).toHaveBeenCalledTimes(1);
  sdk.signIn.mockResolvedValueOnce({ user: { emailVerified: false } }); sdk.verify.mockRejectedValueOnce(failure('auth/too-many-requests'));
  await expect(firebaseResendVerification('cook@example.com', 'right')).rejects.toThrow(/wait/i); expect(sdk.signOut).toHaveBeenCalled();
});
