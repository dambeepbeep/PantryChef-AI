// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { signSession, verifySession } from '@/lib/session-token';

const secret = 'a-test-secret-with-at-least-32-characters';
describe('signed sessions', () => {
  it('accepts a signed user and rejects tampering, expiry, and another secret', async () => {
    const token = await signSession(42, secret, 1000);
    expect(await verifySession(token, secret, 1001)).toBe(42);
    expect(await verifySession(token + 'x', secret, 1001)).toBeNull();
    expect(await verifySession(token, secret, 1000 + 60 * 60 * 24 * 8)).toBeNull();
    expect(await verifySession(token, secret + 'wrong', 1001)).toBeNull();
    expect(await verifySession('broken', secret)).toBeNull();
  });
  it('refuses insecure signing configuration', async () => {
    await expect(signSession(1, 'short')).rejects.toThrow();
  });
});
