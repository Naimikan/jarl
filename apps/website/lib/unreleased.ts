/** What the docs describe and the last version on npm does not have: they are built from `main`. */
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import reactPackage from '../../../packages/react/package.json';
import { REPO_ROOT } from './releases';
import { JARL_VERSION } from './version';

/**
 * The entry points of the last release, from its git tag. None without the tag: while a version is being
 * published, everything is in it.
 */
const readReleasedEntries = () => {
  try {
    const file = execFileSync(
      'git',
      ['show', `@jarl-ui/react@${JARL_VERSION}:packages/react/package.json`],
      { cwd: REPO_ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    );

    return Object.keys((JSON.parse(file) as typeof reactPackage).exports);
  } catch {
    return undefined;
  }
};

const releasedEntries = readReleasedEntries();

/** The entry point a page documents, when no version on npm has it: `@jarl-ui/react/textarea`. */
export const getUnreleasedEntry = (href: string) => {
  const entry = `./${href.split('/').at(-1)}`;

  return releasedEntries && entry in reactPackage.exports && !releasedEntries.includes(entry)
    ? `@jarl-ui/react${entry.slice(1)}`
    : undefined;
};

/** Whether what came after a version is still to be released. */
export const isUnreleased = (after?: string) => after === JARL_VERSION;

const CHANGESETS = join(REPO_ROOT, '.changeset');

/** Whether a change of the packages waits for the next version: a release removes its changesets. */
export const HAS_UNRELEASED = readdirSync(CHANGESETS)
  .filter((file) => file.endsWith('.md'))
  .some((file) => {
    // The packages are between the first two lines of dashes. An empty changeset has none.
    const [, packages = ''] = readFileSync(join(CHANGESETS, file), 'utf8').split(/^---$/m);

    return /@jarl-ui\/(react|theme)\b/.test(packages);
  });

/** The header says which version the docs are for. */
export const UNRELEASED_LABEL = 'Not released yet:';

/** In Markdown there is no header. */
export const UNRELEASED_MARKDOWN_LABEL = `Not released yet (${JARL_VERSION} is the latest on npm):`;
