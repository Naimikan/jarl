// PreToolUse: stops edits and commands that break the rules in AGENTS.md before they happen.
import { existsSync, readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const input = JSON.parse(readFileSync(0, 'utf8'));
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

const PUBLISHED = { 'packages/react': '@jarl/react', 'packages/theme': '@jarl/theme' };
const DEP_FIELDS = ['dependencies', 'peerDependencies', 'optionalDependencies'];

const depNames = (json) => {
  try {
    const pkg = JSON.parse(json);
    return new Set(DEP_FIELDS.flatMap((field) => Object.keys(pkg[field] ?? {})));
  } catch {
    return new Set();
  }
};

const cssImports = (text) =>
  new Set(text.match(/^\s*import\s+(?:[^'"]+from\s+)?['"][^'"]+\.css['"]/gm) ?? []);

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
  const file = relative(root, resolve(root, args.file_path ?? ''));
  const current = existsSync(resolve(root, file)) ? readFileSync(resolve(root, file), 'utf8') : '';

  for (const [dir, name] of Object.entries(PUBLISHED)) {
    if (file === `${dir}/package.json`) {
      const before = depNames(current);
      const added = [...depNames(nextContent(current))].filter((dep) => !before.has(dep));
      if (added.length > 0) {
        decide(
          'ask',
          `Adds ${added.join(', ')} as a runtime dependency of ${name}. AGENTS.md: ask first.`,
        );
      }
    }
  }

  if (file.startsWith('packages/react/src/')) {
    const before = cssImports(current);
    const added = [...cssImports(nextContent(current))].filter((line) => !before.has(line));
    if (added.length > 0) {
      decide(
        'deny',
        '@jarl/react is headless: no CSS imports. Put the styles in packages/theme/src/components/<name>/styles.css inside @layer jarl.',
      );
    }
  }
}

if (tool === 'Bash') {
  const command = args.command ?? '';

  for (const segment of command.split(/&&|\|\||;|\n/)) {
    const words = segment.trim().split(/\s+/);
    const at = words.indexOf('push');
    if (words[0] !== 'git' || at === -1) {
      continue;
    }

    const refs = words.slice(at + 1).filter((word) => !word.startsWith('-'));
    const targetsMain = refs.slice(1).some((ref) => /(^|:)(refs\/heads\/)?main$/.test(ref));
    let onMain = false;
    try {
      onMain =
        refs.length < 2 &&
        readFileSync(resolve(root, '.git/HEAD'), 'utf8').trim() === 'ref: refs/heads/main';
    } catch {}

    if (targetsMain || onMain) {
      decide('deny', 'No pushing to main: create a branch and open a pull request.');
    }
  }

  const adds = /\bpnpm\b.*\s(?:add|install|i)\s+\S/.test(command);
  const filtersPublished =
    /--filter[= ]+(?:@jarl\/(?:react|theme)|\.\/packages\/(?:react|theme))\b/.test(command);
  const insidePublished = /\bcd\s+\S*packages\/(?:react|theme)\b/.test(command);
  if (adds && (filtersPublished || insidePublished) && !/\s(?:-D|--save-dev)\b/.test(command)) {
    decide('ask', 'Adds a runtime dependency to @jarl/react or @jarl/theme. AGENTS.md: ask first.');
  }
}
