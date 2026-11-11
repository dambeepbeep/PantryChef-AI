// @vitest-environment node
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
it('sanitizes malformed credential errors before Node can print credential snippets', () => {
  const result = spawnSync(process.execPath, ['--experimental-strip-types', 'scripts/firebase-migration.mjs'], { encoding: 'utf8', env: { ...process.env, GOOGLE_APPLICATION_CREDENTIALS: resolve('tests/fixtures/firebase-invalid-credential.json') } });
  expect(result.status).toBe(1);
  expect(result.stderr).not.toContain('sentinel');
  expect(result.stderr).toContain('Migration did not complete');
});
