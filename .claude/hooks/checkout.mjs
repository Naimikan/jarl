// What the hooks share. In a worktree session CLAUDE_PROJECT_DIR is still the main checkout, so
// everything starts from the directory Claude is working in.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

export const input = JSON.parse(readFileSync(0, 'utf8'));

export const git = (cwd, ...args) => {
  try {
    return execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return '';
  }
};

export const rootOf = (cwd) =>
  git(cwd, 'rev-parse', '--show-toplevel') || process.env.CLAUDE_PROJECT_DIR;

const lines = (text) => text.split('\n').filter(Boolean);

/** The files a branch changes; without a branch, those of the current one plus the uncommitted work. */
export const changedFiles = (root, branch) => [
  ...new Set([
    ...lines(git(root, 'diff', '--name-only', `origin/main...${branch ?? 'HEAD'}`)),
    ...(branch ? [] : lines(git(root, 'diff', '--name-only', 'HEAD'))),
    ...(branch ? [] : lines(git(root, 'ls-files', '--others', '--exclude-standard'))),
  ]),
];

/** The reviewers that finished in this session since its last pull request, one per line. */
export const REVIEWS = resolve(tmpdir(), `jarl-reviews-${input.session_id}`);
