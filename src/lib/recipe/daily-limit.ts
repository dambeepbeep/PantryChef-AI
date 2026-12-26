import 'server-only';
import { usingFirebase } from '@/lib/backend';

export function dailyLimit() {
  const value = process.env.DAILY_RECIPE_LIMIT;
  return value && /^\d+$/.test(value) ? Number(value) : 10;
}
/** Days change at midnight in Malaysia (UTC+8, no daylight saving). */
export function malaysiaDay(now = new Date()) { return new Date(now.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10); }

export type UsagePort = { update(uid: string, day: string, change: (count: number) => number): Promise<{ before: number; after: number }> };
async function firestorePort(): Promise<UsagePort> {
  const { adminServices } = await import('@/lib/firebase/admin');
  const { db } = adminServices();
  return { update: (uid, day, change) => db.runTransaction(async transaction => {
    const ref = db.collection('users').doc(uid).collection('usage').doc(day);
    const before = Number((await transaction.get(ref)).data()?.recipes ?? 0); const after = change(before);
    if (after !== before) transaction.set(ref, { recipes: after });
    return { before, after };
  }) };
}
function validUid(uid: string) { if (!uid || uid.includes('/') || uid.length > 128) throw new Error('Invalid user'); }
export async function reserveFirebaseRecipe(uid: string, day: string, port?: UsagePort) {
  validUid(uid); const limit = dailyLimit();
  const { before, after } = await (port ?? await firestorePort()).update(uid, day, count => count < limit ? count + 1 : count);
  return after > before;
}
export async function releaseFirebaseRecipe(uid: string, day: string, port?: UsagePort) {
  validUid(uid); await (port ?? await firestorePort()).update(uid, day, count => Math.max(0, count - 1));
}
/** Counts one recipe against today's limit before the AI is called. Returns null when the limit is reached. */
export async function reserveRecipe(userId: number | string): Promise<{ release(): Promise<void> } | null> {
  const day = malaysiaDay();
  if (usingFirebase()) {
    if (typeof userId !== 'string') throw new Error('Invalid Firebase identity');
    return await reserveFirebaseRecipe(userId, day) ? { release: () => releaseFirebaseRecipe(userId, day) } : null;
  }
  // The local SQLite fallback counts saved recipes, which needs no extra table.
  const { prisma } = await import('@/lib/db');
  const used = await prisma.recipe.count({ where: { userId: Number(userId), createdAt: { gte: new Date(`${day}T00:00:00+08:00`) } } });
  return used < dailyLimit() ? { release: async () => {} } : null;
}
