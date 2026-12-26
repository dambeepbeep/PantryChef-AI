// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest';
vi.mock('@/lib/firebase/admin', () => ({ adminServices: () => { throw new Error('No cloud tests'); } }));
import { dailyLimit, malaysiaDay, releaseFirebaseRecipe, reserveFirebaseRecipe } from '@/lib/recipe/daily-limit';
afterEach(() => { delete process.env.DAILY_RECIPE_LIMIT; });
function memory() {
  const counts = new Map<string, number>();
  return { counts, update: async (uid: string, day: string, change: (count: number) => number) => {
    const before = counts.get(`${uid}/${day}`) ?? 0; const after = change(before); counts.set(`${uid}/${day}`, after); return { before, after };
  } };
}
it('uses ten a day unless a valid whole number is configured', () => {
  expect(dailyLimit()).toBe(10);
  process.env.DAILY_RECIPE_LIMIT = '3'; expect(dailyLimit()).toBe(3);
  for (const bad of ['', 'lots', '-1', '2.5']) { process.env.DAILY_RECIPE_LIMIT = bad; expect(dailyLimit()).toBe(10); }
});
it('starts a new day at midnight in Malaysia', () => {
  expect(malaysiaDay(new Date('2026-12-26T15:59:59Z'))).toBe('2026-12-26');
  expect(malaysiaDay(new Date('2026-12-26T16:00:00Z'))).toBe('2026-12-27');
});
it('stops each cook at the limit without affecting others or the next day', async () => {
  process.env.DAILY_RECIPE_LIMIT = '2'; const port = memory();
  expect(await reserveFirebaseRecipe('a', '2026-12-26', port)).toBe(true);
  expect(await reserveFirebaseRecipe('a', '2026-12-26', port)).toBe(true);
  expect(await reserveFirebaseRecipe('a', '2026-12-26', port)).toBe(false);
  expect(port.counts.get('a/2026-12-26')).toBe(2);
  expect(await reserveFirebaseRecipe('b', '2026-12-26', port)).toBe(true);
  expect(await reserveFirebaseRecipe('a', '2026-12-27', port)).toBe(true);
});
it('gives a recipe back and never drops below zero', async () => {
  const port = memory(); await reserveFirebaseRecipe('a', 'd', port);
  await releaseFirebaseRecipe('a', 'd', port); await releaseFirebaseRecipe('a', 'd', port);
  expect(port.counts.get('a/d')).toBe(0);
});
it('rejects an account id that could point at another document', async () => {
  await expect(reserveFirebaseRecipe('a/b', 'd', memory())).rejects.toThrow();
});
