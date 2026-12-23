// Stop, and guard.mjs before a pull request: lints what changed and runs the typecheck, the tests and the
// contrast check. Turbo works out what a change affects and takes the rest from its cache. It rewrites
// nothing, since the change may be the user's: the commit hook does the formatting.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import { changedFiles, input, rootOf } from './checkout.mjs';

const root = rootOf(input.cwd);
const changed = changedFiles(root);
if (changed.length === 0) {
  process.exit(0);
}

const present = changed.filter((file) => existsSync(resolve(root, file)));
const CHECKS = [
  ['biome', 'lint', '--no-errors-on-unmatched', '--files-ignore-unknown=true', ...present],
  ['turbo', 'run', 'typecheck', 'test', 'check:contrast', '--output-logs=errors-only'],
];

for (const [tool, ...args] of CHECKS) {
  const { error, status, stderr, stdout } = spawnSync(
    resolve(root, 'node_modules/.bin', tool),
    args,
    {
      cwd: root,
      encoding: 'utf8',
      env: { ...process.env, FORCE_COLOR: '0' },
      maxBuffer: 64 * 1024 * 1024,
    },
  );
  if (status === 0) {
    continue;
  }

  if (input.stop_hook_active) {
    process.stdout.write(JSON.stringify({ systemMessage: `${tool} is still failing in ${root}` }));
    process.exit(0);
  }

  const output = [error, stdout, stderr].filter(Boolean).join('\n').slice(-6000);
  process.stderr.write(
    error?.code === 'ENOENT'
      ? `${tool} is not installed in ${root}: run \`pnpm install\` there.`
      : `${tool} failed in ${root}:\n${output}\nFix it before going on. If the failure is in work that is not yours, leave it and tell the user.`,
  );
  process.exit(2);
}
