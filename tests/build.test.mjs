import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const BUILD = fileURLToPath(new URL('../scripts/build.mjs', import.meta.url));

test('the build fails on an invalid APP_VERSION', () => {
  for (const appVersion of ['main', 'ABCDEF1234', 'abc12', '1.0.0', 'g123456789']) {
    const run = spawnSync(process.execPath, [BUILD], { env: { ...process.env, APP_VERSION: appVersion } });
    assert.notEqual(run.status, 0, appVersion);
    assert.match(String(run.stderr), /APP_VERSION must be a lowercase git commit hash or dev/, appVersion);
  }
});
