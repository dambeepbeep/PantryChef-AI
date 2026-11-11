const lifetime = 60 * 60 * 24 * 7;
const encoder = new TextEncoder();
async function signingKey(secret: string) {
  if (secret.length < 32) throw new Error('SESSION_SECRET must contain at least 32 characters.');
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
function encode(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function decode(value: string) {
  return Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
}
export async function signSession(userId: number, secret: string, now = Math.floor(Date.now() / 1000)) {
  if (!Number.isSafeInteger(userId) || userId < 1) throw new Error('Invalid user');
  const payload = encode(encoder.encode(JSON.stringify({ sub: userId, exp: now + lifetime })));
  const signature = await crypto.subtle.sign('HMAC', await signingKey(secret), encoder.encode(payload));
  return `${payload}.${encode(new Uint8Array(signature))}`;
}
export async function verifySession(token: string, secret: string, now = Math.floor(Date.now() / 1000)): Promise<number | null> {
  try {
    if (token.length > 1024) return null;
    const parts = token.split('.');
    if (parts.length !== 2 || !parts.every(p => /^[A-Za-z0-9_-]+$/.test(p))) return null;
    const [payload, signature] = parts;
    if (!await crypto.subtle.verify('HMAC', await signingKey(secret), decode(signature), encoder.encode(payload))) return null;
    const data = JSON.parse(new TextDecoder().decode(decode(payload)));
    return Number.isSafeInteger(data.sub) && data.sub > 0 && Number.isSafeInteger(data.exp) && data.exp > now ? data.sub : null;
  } catch { return null; }
}
