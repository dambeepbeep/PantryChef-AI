function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
  return value;
}
export async function migrateAccount(source, port, apply = false) {
  const { user, records } = source;
  if (user.email !== 'adam@gmail.com' || !Number.isSafeInteger(user.id)) throw new Error('Account is outside the migration allowlist');
  const uid = `legacy-${user.id}`;
  const existing = await port.findUser(user.email); const byUid = await port.findUid(uid);
  if ((existing && existing.uid !== uid) || (byUid && byUid.email !== user.email)) throw new Error('Remote account conflict; nothing will be overwritten');
  const verifyUser = remote => {
    if (!remote || remote.uid !== uid || remote.email !== user.email || remote.disabled || remote.emailVerified !== false || remote.displayName !== user.displayName || remote.customClaims?.pantrychefLegacyUserId !== user.id) throw new Error('Remote account import metadata conflict; nothing will be overwritten');
  };
  if (existing || byUid) verifyUser(existing ?? byUid);
  const profile = { id: uid, email: user.email, displayName: user.displayName, language: user.language, createdAt: user.createdAt, legacyUserId: user.id };
  const allRecords = [{ path: `users/${uid}`, value: profile }, ...records.map(record => {
    if (!/^(recipes|pantry|favourites)\/[^/]+$/.test(record.path)) throw new Error('Invalid migration path');
    return { path: `users/${uid}/${record.path}`, value: record.value };
  })];
  // Preflight every document before any cloud write.
  for (const record of allRecords) {
    const remote = await port.read(record.path);
    if (remote && JSON.stringify(canonical(remote)) !== JSON.stringify(canonical(record.value))) throw new Error(`Remote document conflict: ${record.path}`);
  }
  const result = { applied: apply, accounts: 1, recipes: records.filter(record => record.path.startsWith('recipes/')).length, pantry: records.filter(record => record.path.startsWith('pantry/')).length, favourites: records.filter(record => record.path.startsWith('favourites/')).length };
  if (!apply) return result;
  if (!existing && !byUid) await port.importUser({ uid, email: user.email, displayName: user.displayName, passwordHash: user.passwordHash, algorithm: 'BCRYPT', emailVerified: false, customClaims: { pantrychefLegacyUserId: user.id } });
  verifyUser(await port.findUid(uid));
  for (const record of allRecords) if (!await port.read(record.path)) await port.create(record.path, record.value);
  for (const record of allRecords) if (JSON.stringify(canonical(await port.read(record.path))) !== JSON.stringify(canonical(record.value))) throw new Error(`Import verification failed: ${record.path}`);
  return result;
}
export function migrationMetadata(row, ownerRecipeIds, parsePreferences) {
  const preferences = parsePreferences(JSON.parse(row.constraints));
  if (row.servings !== preferences.servings || row.language !== preferences.language || row.difficulty !== preferences.difficulty || row.diet !== preferences.diet || row.mode !== preferences.mode || row.cookMinutes > preferences.maxMinutes) throw new Error('Recipe preferences do not match source fields');
  if (row.parentRecipeId !== null && !ownerRecipeIds.has(row.parentRecipeId)) throw new Error('Recipe parent is outside this account');
  return { preferences, parentRecipeId: row.parentRecipeId === null ? null : `legacy-${row.parentRecipeId}` };
}
