// Installs the apps that Quick start offers from npm, out of the repository, and builds them. With pnpm and not
// npm, as Quick start says, to follow the rules of this repository for new versions.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));

// All the rules, except for Jarl's own versions, which can be of today.
const RULES = readFileSync(join(ROOT, 'pnpm-workspace.yaml'), 'utf8').replace(
  /^minimumReleaseAgeExclude:$/m,
  "$&\n  - '@jarl-ui/*'",
);

const folder = mkdtempSync(join(tmpdir(), 'jarl-install-'));
const run = (command, args, cwd = folder) =>
  execFileSync(command, args, { cwd, env: { ...process.env, CI: 'true' }, stdio: 'inherit' });

try {
  run('node', [join(ROOT, 'apps/website/bin/pack-examples.mjs'), folder]);

  for (const name of ['vite', 'next']) {
    const app = join(folder, `jarl-${name}`);

    run('tar', ['-xzf', `${name}.tgz`]);
    writeFileSync(join(app, 'pnpm-workspace.yaml'), RULES);
    run('pnpm', ['install', '--ignore-scripts'], app);
    run('pnpm', ['run', 'build'], app);
  }
} finally {
  rmSync(folder, { force: true, recursive: true });
}
