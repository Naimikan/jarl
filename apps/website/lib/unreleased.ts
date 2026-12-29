/** What the docs describe and the last version on npm does not have: they are built from `main`. */
import { execFileSync } from 'node:child_process';

import reactPackage from '../../../packages/react/package.json';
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
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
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

export const UNRELEASED_LABEL = `Not in version ${JARL_VERSION}, the last one on npm:`;
