import 'dotenv/config';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import Database from 'better-sqlite3';
import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { recipeOutput, generateInput } from '../src/lib/recipe/schema.ts';
import { migrateAccount, migrationMetadata } from './firebase-migration-core.mjs';
async function main() {
const apply = process.argv.includes('--apply');
const projectId = 'pantrychef-ai-e4428';
const credential = JSON.parse(readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, 'utf8'));
if (credential.project_id !== projectId) throw new Error('Credential project mismatch');
const app = initializeApp({ credential: applicationDefault(), projectId });
const auth = getAuth(app); const cloud = getFirestore(app);
const sqlite = new Database('prisma/dev.db', { readonly: true });
const folder = '.superpowers/firebase-migration'; mkdirSync(folder, { recursive: true });
if (apply && !existsSync(`${folder}/sqlite-backup.db`)) await sqlite.backup(`${folder}/sqlite-backup.db`);
const raw = sqlite.prepare('SELECT * FROM users WHERE email = ?').get('adam@gmail.com');
if (!raw) throw new Error('Allowlisted local account not found');
const iso = value => new Date(value).toISOString();
const user = { ...raw, createdAt: iso(raw.createdAt) };
const rows = sqlite.prepare('SELECT * FROM recipes WHERE userId = ? ORDER BY id').all(user.id);
const records = rows.map(row => {
  const metadata = migrationMetadata(row, new Set(rows.map(recipe => recipe.id)), value => generateInput.parse(value));
  const ingredients = sqlite.prepare('SELECT name, quantity, substitution, isFromUser FROM recipe_ingredients WHERE recipeId = ? ORDER BY id').all(row.id).map(item => ({ name: item.name, quantity: item.quantity, isFromUser: Boolean(item.isFromUser), ...(item.substitution ? { substitution: item.substitution } : {}) }));
  const steps = sqlite.prepare('SELECT instruction FROM recipe_steps WHERE recipeId = ? ORDER BY stepNumber').all(row.id).map(step => step.instruction);
  const output = recipeOutput.parse({ title: row.title, story: row.story, cookMinutes: row.cookMinutes, caloriesPerServing: row.caloriesPerServing, ingredients, steps, chefTips: JSON.parse(row.chefTips) });
  return { path: `recipes/legacy-${row.id}`, value: { ...output, ...metadata, servings: row.servings, language: row.language, mode: row.mode, createdAt: iso(row.createdAt), remixType: row.remixType, requestedCuisine: row.requestedCuisine } };
});
for (const row of sqlite.prepare('SELECT * FROM pantry_items WHERE userId = ?').all(user.id)) records.push({ path: `pantry/legacy-${row.id}`, value: { name: row.name, normalizedName: row.normalizedName, createdAt: iso(row.createdAt) } });
for (const row of sqlite.prepare('SELECT * FROM favourites WHERE user_id = ?').all(user.id)) {
  if (!rows.some(recipe => recipe.id === row.recipe_id)) throw new Error('Favourite references a recipe outside this account');
  records.push({ path: `favourites/legacy-${row.recipe_id}`, value: { recipeId: `legacy-${row.recipe_id}`, savedAt: iso(row.saved_at) } });
}
sqlite.close();
const maybeUser = operation => operation.catch(error => { if (error.code === 'auth/user-not-found') return null; throw new Error('Firebase account lookup failed'); });
const port = {
  findUser: email => maybeUser(auth.getUserByEmail(email)), findUid: uid => maybeUser(auth.getUser(uid)),
  importUser: async user => { const result = await auth.importUsers([{ uid: user.uid, email: user.email, displayName: user.displayName, emailVerified: false, passwordHash: Buffer.from(user.passwordHash), customClaims: user.customClaims }], { hash: { algorithm: 'BCRYPT' } }); if (result.failureCount) throw new Error('Firebase account import failed'); },
  read: async path => { const snapshot = await cloud.doc(path).get(); return snapshot.exists ? snapshot.data() : null; },
  create: async (path, value) => { await cloud.doc(path).create(value); writeFileSync(`${folder}/progress.json`, JSON.stringify({ lastCompletedPath: path, updatedAt: new Date().toISOString() })); }
};
try {
  const result = await migrateAccount({ user, records }, port, apply);
  console.log(JSON.stringify(result));
} catch (error) {
  // Messages from our core are safe; never print SDK errors or credential data.
  console.error(error.message?.startsWith('Remote ') || error.message?.startsWith('Import verification') ? error.message : 'Migration did not complete. Local data is preserved; investigate before retrying.'); process.exitCode = 1;
} finally { await cloud.terminate(); }
}
main().catch(() => { console.error('Migration did not complete. Local data is preserved; inspect configuration before retrying.'); process.exitCode = 1; });
