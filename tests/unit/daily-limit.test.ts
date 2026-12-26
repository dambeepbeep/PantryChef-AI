// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest';
vi.mock('@/lib/firebase/admin', () => ({ adminServices: () => { throw new Error('No cloud tests'); } }));
import { appDailyLimit, dailyLimit, malaysiaDay, releaseFirebaseRecipe, reserveFirebaseRecipe, type UsageCounts } from '@/lib/recipe/daily-limit';
afterEach(() => { delete process.env.DAILY_RECIPE_LIMIT; delete process.env.DAILY_APP_RECIPE_LIMIT; });
function memory() {
  const counts = new Map<string, number>();
  return { counts, update: async (uid: string, day: string, change: (counts: UsageCounts) => UsageCounts) => {
    const next = change({ person: counts.get(`${uid}/${day}`) ?? 0, app: counts.get(day) ?? 0 });
    counts.set(`${uid}/${day}`, next.person); counts.set(day, next.app);
  } };
}
it('uses ten a day per person and fifty for the app unless valid whole numbers are configured', () => {
  for (const [name, read, fallback] of [['DAILY_RECIPE_LIMIT', dailyLimit, 10], ['DAILY_APP_RECIPE_LIMIT', appDailyLimit, 50]] as const) {
    expect(read()).toBe(fallback); process.env[name] = '3'; expect(read()).toBe(3);
    for (const bad of ['', 'lots', '-1', '2.5']) { process.env[name] = bad; expect(read()).toBe(fallback); }
  }
});
it('starts a new day at midnight in Malaysia', () => {
  expect(malaysiaDay(new Date('2026-12-26T15:59:59Z'))).toBe('2026-12-26');
  expect(malaysiaDay(new Date('2026-12-26T16:00:00Z'))).toBe('2026-12-27');
});
it('stops each cook at the limit without affecting others or the next day', async () => {
  process.env.DAILY_RECIPE_LIMIT = '2'; const port = memory();
  for (const expected of ['reserved', 'reserved', 'person']) expect(await reserveFirebaseRecipe('a', '2026-12-26', port)).toBe(expected);
  expect(port.counts.get('a/2026-12-26')).toBe(2); expect(port.counts.get('2026-12-26')).toBe(2);
  expect(await reserveFirebaseRecipe('b', '2026-12-26', port)).toBe('reserved');
  expect(await reserveFirebaseRecipe('a', '2026-12-27', port)).toBe('reserved');
});
it('stops every account, including new ones, when the app reaches its limit', async () => {
  process.env.DAILY_APP_RECIPE_LIMIT = '2'; const port = memory();
  await reserveFirebaseRecipe('a', 'd', port); await reserveFirebaseRecipe('b', 'd', port);
  expect(await reserveFirebaseRecipe('new-account', 'd', port)).toBe('app');
  expect(port.counts.get('d')).toBe(2); expect(port.counts.get('new-account/d')).toBe(0);
  expect(await reserveFirebaseRecipe('new-account', 'next', port)).toBe('reserved');
});
it('gives a recipe back to both counts and never drops below zero', async () => {
  const port = memory(); await reserveFirebaseRecipe('a', 'd', port);
  await releaseFirebaseRecipe('a', 'd', port); await releaseFirebaseRecipe('a', 'd', port);
  expect(port.counts.get('a/d')).toBe(0); expect(port.counts.get('d')).toBe(0);
});
it('rejects an account id that could point at another document', async () => {
  await expect(reserveFirebaseRecipe('a/b', 'd', memory())).rejects.toThrow();
});
