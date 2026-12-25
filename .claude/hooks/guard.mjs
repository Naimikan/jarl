// PreToolUse: stops a push to main, asks before a new dependency, and holds a pull request until it has
// been reviewed and its checks pass.
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

import { changedFiles, git, input, REVIEWS, rootOf } from './checkout.mjs';

const { tool_name: tool, tool_input: args = {} } = input;

const decide = (permissionDecision, reason) => {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision,
        permissionDecisionReason: reason,
      },
    }),
  );
  process.exit(0);
};

const DEP_FIELDS = ['dependencies', 'peerDependencies', 'optionalDependencies'];

const depNames = (json) => {
  try {
    const pkg = JSON.parse(json);
    return new Set(DEP_FIELDS.flatMap((field) => Object.keys(pkg[field] ?? {})));
  } catch {
    return new Set();
  }
};

const nextContent = (current) => {
  if (tool === 'Write') {
    return args.content ?? '';
  }
  if (args.replace_all) {
    return current.split(args.old_string).join(args.new_string);
  }
  return current.replace(args.old_string, () => args.new_string);
};

if (tool === 'Write' || tool === 'Edit') {
  const file = args.file_path ?? '';
  const [, name] = file.match(/\/packages\/(react|theme)\/package\.json$/) ?? [];

  if (name) {
    const current = existsSync(file) ? readFileSync(file, 'utf8') : '';
    const before = depNames(current);
    const added = [...depNames(nextContent(current))].filter((dep) => !before.has(dep));
    if (added.length > 0) {
      decide('ask', `Adds ${added.join(', ')} to @jarl-ui/${name}. AGENTS.md: ask first.`);
    }
  }
}

// Which changes each reviewer has to see. Tests on their own need neither.
const REVIEWERS = {
  'jarl-reviewer':
    /^(packages\/(react|theme)\/src|apps\/website\/(app|components|content|lib))\/(?!.*\.test)/,
  'jarl-a11y-reviewer':
    /^(packages\/(react|theme)\/src|apps\/website\/(app|components))\/(?!.*\.test)/,
};

const missingReviews = (files) => {
  const done = existsSync(REVIEWS) ? readFileSync(REVIEWS, 'utf8').split('\n') : [];

  return done.includes('reminded')
    ? []
    : Object.keys(REVIEWERS).filter(
        (name) => !done.includes(name) && files.some((file) => REVIEWERS[name].test(file)),
      );
};

const holdPullRequest = (root, head) => {
  const otherBranch = head === git(root, 'branch', '--show-current') ? undefined : head;

  if (!otherBranch) {
    const { status, stderr } = spawnSync(
      process.execPath,
      [resolve(import.meta.dirname, 'checks.mjs')],
      { encoding: 'utf8', input: JSON.stringify({ ...input, cwd: root }) },
    );
    if (status === 2) {
      decide('deny', stderr);
    }
  }

  const missing = missingReviews(changedFiles(root, otherBranch));
  if (missing.length > 0) {
    appendFileSync(REVIEWS, 'reminded\n');
    decide(
      'deny',
      `Not reviewed yet: run ${missing.join(' and ')} on this change, fix what they find, then open the pull request. If a review already covered it, or the user asked to skip it, say so in the PR body and run this again.`,
    );
  }
  rmSync(REVIEWS, { force: true });
};

/** The command without its quoted text: a commit message or a heredoc can mention other commands. */
const withoutText = (command) =>
  command
    .replace(/\\\n/g, ' ')
    .replace(/<<-?\s*(['"]?)(\w+)\1([^\n]*)\n(?:[\s\S]*?\n)?\s*\2\b/g, '$3')
    .replace(/'[^']*'|"(?:\\.|[^"\\])*"/g, (text) => (/\s/.test(text) ? '""' : text.slice(1, -1)));

if (tool === 'Bash') {
  let { cwd } = input;
  let switchedTo;

  for (const part of withoutText(args.command ?? '').split(/&&|\|\||[\n;|&()]/)) {
    const line = part
      .trim()
      .replace(/^(?:(?:\w+=\S*|time|env|timeout\s+\S+)\s+)+/, '')
      .replace(/\s\d?[<>].*$/, '');

    const [, dir] = line.match(/^cd\s+(\S+)/) ?? [];
    if (dir) {
      cwd = resolve(cwd, dir);
    }

    if (/^gh\s+pr\s+(?:create|new)\b/.test(line)) {
      holdPullRequest(rootOf(cwd), line.match(/\s(?:--head|-H)[=\s]+(\S+)/)?.[1]);
    }

    [, switchedTo = switchedTo] =
      line.match(/^git\s+(?:switch|checkout\s+-b)\s+(?:-\S+\s+)*(\S+)/) ?? [];
    const [, options, pushed] = line.match(/^git((?:\s+-[Cc]\s+\S+)*)\s+push\b(.*)$/) ?? [];
    if (pushed !== undefined) {
      const [, ...refs] = pushed.split(/\s+/).filter((word) => word && !word.startsWith('-'));
      const [, gitDir = ''] = options.match(/\s-C\s+(\S+)/) ?? [];
      const current = switchedTo ?? git(resolve(cwd, gitDir), 'branch', '--show-current');
      if (
        refs.some((ref) => /^(?:\+|.*:)?(?:refs\/heads\/)?main$/.test(ref)) ||
        (current === 'main' && (refs.length === 0 || refs.includes('HEAD')))
      ) {
        decide('deny', 'No pushing to main: create a branch and open a pull request.');
      }
    }

    const published =
      /\/packages\/(?:react|theme)(?:\/|$)/.test(cwd) ||
      /\s(?:--filter|-F|--dir|-C)[=\s]+(?:@jarl-ui\/|\S*packages\/)(?:react|theme)\b/.test(line);
    const adds = /^pnpm\b.*\s(?:add|install|i)\s(?:.*\s)?[^-\s]/.test(line);
    if (published && adds && !/\s(?:-D|--save-dev)\b/.test(line)) {
      decide('ask', 'Adds a dependency to @jarl-ui/react or @jarl-ui/theme. AGENTS.md: ask first.');
    }
  }
}
