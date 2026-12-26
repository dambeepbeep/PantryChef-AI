/** Error messages from this function are safe to show. */
export async function requestDeletion(body: { idToken: string } | { password: string }) {
  let response;
  try { response = await fetch('/api/account', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); }
  catch { throw new Error('Unable to connect. Please try again.'); }
  if (!response.ok) throw new Error((await response.json().catch(() => null))?.error ?? 'Unable to delete your account. Please try again.');
}
