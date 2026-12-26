import 'server-only';
import { usingFirebase } from '@/lib/backend';

const wholeNumber = (value: string | undefined, fallback: number) => value && /^\d+$/.test(value) ? Number(value) : fallback;
export const dailyLimit = () => wholeNumber(process.env.DAILY_RECIPE_LIMIT, 10);
/** Shared by every account, so making extra accounts cannot run up the AI bill. */
export const appDailyLimit = () => wholeNumber(process.env.DAILY_APP_RECIPE_LIMIT, 50);
/** Days change at midnight in Malaysia (UTC+8, no daylight saving). */
export function malaysiaDay(now = new Date()) { return new Date(now.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10); }

export type UsageCounts = { person: number; app: number };
export type UsagePort = { update(uid: string, day: string, change: (counts: UsageCounts) => UsageCounts): Promise<void> };
async function firestorePort(): Promise<UsagePort> {
  const { adminServices } = await import('@/lib/firebase/admin');
  const { db } = adminServices();
  return { update: (uid, day, change) => db.runTransaction(async transaction => {
    const person = db.collection('users').doc(uid).collection('usage').doc(day); const app = db.collection('usage').doc(day);
    const [mine, all] = await transaction.getAll(person, app);
    const before = { person: Number(mine.data()?.recipes ?? 0), app: Number(all.data()?.recipes ?? 0) }; const after = change(before);
    if (after.person !== before.person) transaction.set(person, { recipes: after.person });
    if (after.app !== before.app) transaction.set(app, { recipes: after.app });
  }) };
}
function validUid(uid: string) { if (!uid || uid.includes('/') || uid.length > 128) throw new Error('Invalid user'); }
/** Counts one recipe, or says which limit has been reached without counting it. */
export async function reserveFirebaseRecipe(uid: string, day: string, port?: UsagePort): Promise<'reserved' | 'person' | 'app'> {
  validUid(uid); let result: 'reserved' | 'person' | 'app' = 'app';
  // Firestore may run this more than once, so the result is set afresh each time.
  await (port ?? await firestorePort()).update(uid, day, counts => {
    result = counts.person >= dailyLimit() ? 'person' : counts.app >= appDailyLimit() ? 'app' : 'reserved';
    return result === 'reserved' ? { person: counts.person + 1, app: counts.app + 1 } : counts;
  });
  return result;
}
export async function releaseFirebaseRecipe(uid: string, day: string, port?: UsagePort) {
  validUid(uid); await (port ?? await firestorePort()).update(uid, day, ({ person, app }) => ({ person: Math.max(0, person - 1), app: Math.max(0, app - 1) }));
}
/** Counts one recipe against today's limits before the AI is called. */
export async function reserveRecipe(userId: number | string): Promise<{ release(): Promise<void> } | { reached: 'person' | 'app' }> {
  const day = malaysiaDay();
  if (usingFirebase()) {
    if (typeof userId !== 'string') throw new Error('Invalid Firebase identity');
    const result = await reserveFirebaseRecipe(userId, day);
    return result === 'reserved' ? { release: () => releaseFirebaseRecipe(userId, day) } : { reached: result };
  }
  // The local SQLite fallback has one developer, so it only counts that person's saved recipes and needs no extra table.
  const { prisma } = await import('@/lib/db');
  const used = await prisma.recipe.count({ where: { userId: Number(userId), createdAt: { gte: new Date(`${day}T00:00:00+08:00`) } } });
  return used < dailyLimit() ? { release: async () => {} } : { reached: 'person' };
}
