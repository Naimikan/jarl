// PostToolUse: formats and lints the file Claude just wrote, as the pre-commit hook would.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const { tool_input: args = {} } = JSON.parse(readFileSync(0, 'utf8'));
if (!args.file_path || relative(root, resolve(root, args.file_path)).startsWith('..')) {
  process.exit(0);
}

const result = spawnSync(
  resolve(root, 'node_modules/.bin/biome'),
  ['check', '--write', '--no-errors-on-unmatched', '--files-ignore-unknown=true', args.file_path],
  { cwd: root, encoding: 'utf8' },
);

if (result.status !== 0) {
  process.stderr.write(
    `Biome found problems it could not fix:\n${result.stdout}${result.stderr}`.slice(0, 4000),
  );
  process.exit(2);
}
