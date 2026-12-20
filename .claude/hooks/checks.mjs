// Stop: typechecks and tests every package the work touched before Claude reports it as done.
import { execSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const { stop_hook_active: retried } = JSON.parse(readFileSync(0, 'utf8'));

const git = (args) => {
  try {
    return execSync(`git ${args}`, {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch {
    return '';
  }
};

const branch = git('branch --show-current').trim();
const files = new Set(
  [
    git('diff --name-only HEAD'),
    git('ls-files --others --exclude-standard'),
    branch && branch !== 'main' ? git('diff --name-only origin/main...HEAD') : '',
  ]
    .join('\n')
    .split('\n')
    .filter(Boolean),
);

const PACKAGES = {
  'packages/react/': '@jarl/react',
  'packages/theme/': '@jarl/theme',
  'apps/website/': '@jarl/website',
  'apps/playground/': '@jarl/playground',
};
const touched = Object.entries(PACKAGES)
  .filter(([dir]) => [...files].some((file) => file.startsWith(dir)))
  .map(([, name]) => name);
if (touched.length === 0) {
  process.exit(0);
}

const state = createHash('sha256')
  .update(git('rev-parse HEAD') + git('diff HEAD') + git('ls-files --others --exclude-standard'))
  .digest('hex');
const cacheDir = resolve(root, 'node_modules/.cache/claude-checks');
const cacheFile = resolve(cacheDir, 'passed');
if (existsSync(cacheFile) && readFileSync(cacheFile, 'utf8') === state) {
  process.exit(0);
}

const tasks = touched.flatMap((name) => [
  ['typecheck', name],
  ...(name === '@jarl/react' ? [['test', name]] : []),
  ...(name === '@jarl/theme' &&
  [...files].some((file) => file.startsWith('packages/theme/src/tokens'))
    ? [['check:contrast', name]]
    : []),
]);

for (const [script, name] of tasks) {
  const run = spawnSync('pnpm', ['--filter', name, 'run', script], { cwd: root, encoding: 'utf8' });
  if (run.status !== 0) {
    const output = `${run.stdout}${run.stderr}`.slice(-6000);
    const message = `\`pnpm --filter ${name} ${script}\` failed:\n${output}`;
    if (retried) {
      process.stdout.write(
        JSON.stringify({ systemMessage: `Checks still failing: ${name} ${script}` }),
      );
      process.exit(0);
    }
    process.stderr.write(`${message}\nFix it before reporting the task as done.`);
    process.exit(2);
  }
}

mkdirSync(cacheDir, { recursive: true });
writeFileSync(cacheFile, state);
