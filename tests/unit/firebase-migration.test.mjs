// @vitest-environment node
import { expect, it } from 'vitest';
import { migrateAccount, migrationMetadata } from '../../scripts/firebase-migration-core.mjs';
import { generateInput } from '../../src/lib/recipe/schema.ts';
function fixture() {
  const users = new Map(); const documents = new Map();
  const port = { findUser: async email => [...users.values()].find(user => user.email === email) ?? null, findUid: async uid => users.get(uid) ?? null, importUser: async user => { users.set(user.uid, user); }, read: async path => documents.get(path) ?? null, create: async (path, value) => { documents.set(path, value); } };
  const source = { user: { id: 7, email: 'adam@gmail.com', displayName: 'Adam', passwordHash: 'bcrypt-hash', language: 'en', createdAt: '2026-11-11T00:00:00.000Z' }, records: [{ path: 'recipes/legacy-3', value: { title: 'Rice', createdAt: '2026-11-11T00:00:00.000Z' } }] };
  return { port, source, users, documents };
}
it('dry-runs without writes and migrates only the explicit account with resumable records', async () => {
  const { port, source, users, documents } = fixture();
  expect((await migrateAccount(source, port)).applied).toBe(false); expect(users.size).toBe(0);
  await migrateAccount(source, port, true);
  expect(users.get('legacy-7')).toMatchObject({ algorithm: 'BCRYPT', passwordHash: 'bcrypt-hash', emailVerified: false });
  expect(documents.get('users/legacy-7/recipes/legacy-3')).toMatchObject({ title: 'Rice' });
  await migrateAccount(source, port, true); expect(documents.size).toBe(2);
  source.user.email = 'test@example.com'; await expect(migrateAccount(source, port, true)).rejects.toThrow();
});
it('refuses existing remote identity/document conflicts without overwrite', async () => {
  const { port, source, users, documents } = fixture();
  users.set('other', { uid: 'other', email: 'adam@gmail.com' });
  await expect(migrateAccount(source, port, true)).rejects.toThrow(); expect(documents.size).toBe(0);
  users.clear(); await migrateAccount(source, port, true);
  documents.set('users/legacy-7/recipes/legacy-3', { title: 'Other' });
  await expect(migrateAccount(source, port, true)).rejects.toThrow();
  expect(documents.get('users/legacy-7/recipes/legacy-3').title).toBe('Other');
});
it('resumes a partial import after a transient create failure', async () => {
  const { port, source, users, documents } = fixture(); const create = port.create;
  port.create = async (path, value) => { if (path.includes('/recipes/')) throw new Error('offline'); return create(path, value); };
  await expect(migrateAccount(source, port, true)).rejects.toThrow(); expect(users.size).toBe(1);
  port.create = create; await migrateAccount(source, port, true); expect(documents.size).toBe(2);
});
it('refuses disabled or unproven matching-UID accounts', async () => {
  const { port, source, users } = fixture();
  users.set('legacy-7', { uid: 'legacy-7', email: 'adam@gmail.com', displayName: 'Adam', disabled: true });
  await expect(migrateAccount(source, port, true)).rejects.toThrow();
  users.set('legacy-7', { uid: 'legacy-7', email: 'adam@gmail.com', displayName: 'Adam' });
  await expect(migrateAccount(source, port, true)).rejects.toThrow();
});
it('validates source preferences and parent ownership before importing recipes', () => {
  const input = generateInput.parse({ ingredients: ['rice'] });
  const row = { constraints: JSON.stringify(input), servings: 2, language: 'en', diet: 'none', difficulty: 'easy', cookMinutes: 15, mode: 'standard', parentRecipeId: null };
  expect(migrationMetadata(row, new Set([3]), value => generateInput.parse(value))).toMatchObject({ parentRecipeId: null, preferences: { ingredients: ['rice'] } });
  expect(() => migrationMetadata({ ...row, parentRecipeId: 9 }, new Set([3]), value => generateInput.parse(value))).toThrow();
  expect(() => migrationMetadata({ ...row, constraints: '{}' }, new Set([3]), value => generateInput.parse(value))).toThrow();
});
