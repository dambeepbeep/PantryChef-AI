// @vitest-environment node
import { afterAll, expect, it } from 'vitest';
import { prisma } from '@/lib/db';
import { registerUser, verifyCredentials } from '@/lib/auth';
const email = `auth-${crypto.randomUUID()}@example.com`;
afterAll(async () => { await prisma.user.deleteMany({ where: { email } }); });
it('normalizes email, hashes passwords, and returns only public user fields', async () => {
  const user = await registerUser({ displayName: 'Aisyah', email: email.toUpperCase(), password: 'Pantry123' });
  expect(user.email).toBe(email);
  expect(user).not.toHaveProperty('passwordHash');
  const stored = await prisma.user.findUniqueOrThrow({ where: { email } });
  expect(stored.passwordHash).not.toBe('Pantry123');
  expect((await verifyCredentials(email.toUpperCase(), 'Pantry123'))?.id).toBe(user.id);
  expect(await verifyCredentials(email, 'incorrect')).toBeNull();
  expect(await verifyCredentials('missing@example.com', 'incorrect')).toBeNull();
  await expect(registerUser({ displayName: 'Other', email, password: 'Pantry123' })).rejects.toThrow();
});
it('rejects invalid registration before storage', async () => {
  await expect(registerUser({ displayName: '', email: 'invalid', password: 'short' })).rejects.toThrow();
});
