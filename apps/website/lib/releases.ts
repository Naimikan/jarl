/**
 * Release data for the website, read at build time from the packages' own files.
 *
 * Changesets (`pnpm changeset version`) writes a CHANGELOG.md per package with
 * `@changesets/changelog-github`. This module parses those files into releases: one per version
 * number, with its changes grouped by component.
 *
 * Writing a changeset so it lands in the right group: start the description with the component name
 * and a colon (`Button: Fix Space activation on key up.`). Anything else goes to "General changes".
 *
 * A release can have hand-written highlights for the timeline in
 * `apps/website/content/releases/<version>.md` (a Markdown list). Without them, the timeline shows its
 * first changes, breaking changes and features first.
 *
 * Until the first release the changelogs do not exist and `getReleases()` returns an empty list.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** The packages shown in the releases, in display order. */
const PACKAGES = [
  { name: '@jarl/react', dir: 'packages/react' },
  { name: '@jarl/theme', dir: 'packages/theme' },
] as const;

const WEBSITE_ROOT = process.cwd();
const REPO_ROOT = join(WEBSITE_ROOT, '..', '..');
const HIGHLIGHTS_DIR = join(WEBSITE_ROOT, 'content', 'releases');
const MAX_HIGHLIGHTS = 4;

export const GENERAL_GROUP = 'General changes';

export type ChangeType = 'major' | 'minor' | 'patch';

export interface ChangeEntry {
  author?: { name: string; url: string };
  commit?: { hash: string; url: string };
  /** The component named at the start of the description (`Button: ...`). */
  component?: string;
  /** The description, in Markdown, without the component prefix. */
  description: string;
  package: string;
  pullRequest?: { number: string; url: string };
  type: ChangeType;
}

export interface PackageVersion {
  /** Internal dependencies bumped in this version, e.g. `@jarl/theme@0.1.1`. */
  dependencies: string[];
  entries: ChangeEntry[];
  name: string;
  version: string;
}

export interface ChangeGroup {
  entries: ChangeEntry[];
  name: string;
}

export interface Release {
  /** ISO date (YYYY-MM-DD) of the git tag, when there is one. */
  date?: string;
  /** "General changes" first, then components in alphabetical order. */
  groups: ChangeGroup[];
  /** Short summary for the timeline, in Markdown. */
  highlights: string[];
  /** Packages released in this version. */
  packages: PackageVersion[];
  /** URL segment: `v0-2-0`. */
  slug: string;
  version: string;
}

const HEADINGS: Record<string, ChangeType> = {
  'Major Changes': 'major',
  'Minor Changes': 'minor',
  'Patch Changes': 'patch',
};

const LINK = /\[([^\]]+)\]\(([^)]+)\)/;
/** One to three capitalized words, then a colon: `Button:`, `Input Number:`. */
const COMPONENT_PREFIX = /^([A-Z][\w.]*(?: [A-Z][\w.]*){0,2}): /;

export const toReleaseSlug = (version: string) => `v${version.replaceAll('.', '-')}`;

/**
 * Parses one entry written by `@changesets/changelog-github`:
 * `[#12](pr-url) [`abc1234`](commit-url) Thanks [@user](user-url)! - Button: Description`.
 * Plain entries (`abc1234: Description`, or just text) are accepted too.
 */
export const parseEntry = (raw: string, type: ChangeType, pkg: string): ChangeEntry => {
  const entry: ChangeEntry = { description: raw.trim(), type, package: pkg };
  const separator = raw.indexOf(' - ');
  const meta = separator >= 0 ? raw.slice(0, separator) : '';

  if (separator >= 0 && LINK.test(meta)) {
    entry.description = raw.slice(separator + 3).trim();

    for (const [, text, url] of meta.matchAll(new RegExp(LINK, 'g'))) {
      if (text?.startsWith('#')) {
        entry.pullRequest = { number: text.slice(1), url: url as string };
      } else if (text?.startsWith('`')) {
        entry.commit = { hash: text.replaceAll('`', ''), url: url as string };
      } else if (text?.startsWith('@')) {
        entry.author = { name: text.slice(1), url: url as string };
      }
    }
  } else {
    entry.description = raw.replace(/^[0-9a-f]{7,40}: /, '').trim();
  }

  const component = COMPONENT_PREFIX.exec(entry.description);

  if (component) {
    entry.component = component[1];
    entry.description = entry.description.slice(component[0].length);
  }

  return entry;
};

/** Parses a CHANGELOG.md written by changesets into its versions, newest first. */
export const parseChangelog = (name: string, markdown: string): PackageVersion[] => {
  const versions: PackageVersion[] = [];
  let current: PackageVersion | undefined;
  let type: ChangeType | undefined;
  let entryLines: string[] | undefined;
  let inDependencies = false;

  const flush = () => {
    if (current && type && entryLines) {
      current.entries.push(parseEntry(entryLines.join('\n').trim(), type, name));
    }

    entryLines = undefined;
  };

  for (const line of markdown.split('\n')) {
    const version = /^## (\S+)/.exec(line);
    const heading = /^### (.+)/.exec(line);

    if (version) {
      flush();
      current = { name, version: version[1] as string, entries: [], dependencies: [] };
      versions.push(current);
      type = undefined;
    } else if (heading) {
      flush();
      type = HEADINGS[(heading[1] as string).trim()];
    } else if (current && type && line.startsWith('- ')) {
      flush();
      inDependencies = line.startsWith('- Updated dependencies');

      if (!inDependencies) {
        entryLines = [line.slice(2)];
      }
    } else if (current && inDependencies && /^\s+- /.test(line)) {
      current.dependencies.push(line.trim().slice(2));
    } else if (entryLines && (line.startsWith('  ') || line.trim() === '')) {
      entryLines.push(line.slice(2));
    }
  }

  flush();

  return versions;
};

const TYPE_ORDER: Record<ChangeType, number> = { major: 0, minor: 1, patch: 2 };

const compareVersions = (a: string, b: string) => {
  const [pa, pb] = [a, b].map((each) =>
    each.split(/[.-]/).map((part) => Number.parseInt(part, 10) || 0),
  ) as [number[], number[]];

  for (let index = 0; index < Math.max(pa.length, pb.length); index += 1) {
    const difference = (pb[index] ?? 0) - (pa[index] ?? 0);

    if (difference !== 0) {
      return difference;
    }
  }

  return 0;
};

/** The creation date of the tag `changeset publish` adds (`@jarl/react@0.2.0`), if git has it. */
const tagDate = (name: string, version: string): string | undefined => {
  try {
    const output = execFileSync(
      'git',
      ['for-each-ref', '--format=%(creatordate:short)', `refs/tags/${name}@${version}`],
      { cwd: REPO_ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    ).trim();

    return output || undefined;
  } catch {
    return undefined;
  }
};

const readHighlights = (version: string): string[] | undefined => {
  const file = join(HIGHLIGHTS_DIR, `${version}.md`);

  if (!existsSync(file)) {
    return undefined;
  }

  return readFileSync(file, 'utf8')
    .split('\n')
    .filter((line) => line.startsWith('- '))
    .map((line) => line.slice(2).trim());
};

const groupEntries = (entries: ChangeEntry[]): ChangeGroup[] => {
  const groups = new Map<string, ChangeEntry[]>();

  for (const entry of entries) {
    const name = entry.component ?? GENERAL_GROUP;
    groups.set(name, [...(groups.get(name) ?? []), entry]);
  }

  return [...groups.entries()]
    .sort(([a], [b]) => (a === GENERAL_GROUP ? -1 : b === GENERAL_GROUP ? 1 : a.localeCompare(b)))
    .map(([name, groupEntries]) => ({
      name,
      entries: groupEntries.sort((x, y) => TYPE_ORDER[x.type] - TYPE_ORDER[y.type]),
    }));
};

const firstLine = (markdown: string) => markdown.split('\n')[0]?.trim() ?? '';

/** Every release, newest first. */
export const getReleases = (): Release[] => {
  const byVersion = new Map<string, PackageVersion[]>();

  for (const { name, dir } of PACKAGES) {
    const file = join(REPO_ROOT, dir, 'CHANGELOG.md');

    if (!existsSync(file)) {
      continue;
    }

    for (const version of parseChangelog(name, readFileSync(file, 'utf8'))) {
      byVersion.set(version.version, [...(byVersion.get(version.version) ?? []), version]);
    }
  }

  return [...byVersion.entries()]
    .sort(([a], [b]) => compareVersions(a, b))
    .map(([version, packages]) => {
      const entries = packages.flatMap((each) => each.entries);
      const byImportance = [...entries].sort((x, y) => TYPE_ORDER[x.type] - TYPE_ORDER[y.type]);

      return {
        version,
        slug: toReleaseSlug(version),
        date: packages.map((each) => tagDate(each.name, version)).find(Boolean),
        highlights:
          readHighlights(version) ??
          byImportance
            .slice(0, MAX_HIGHLIGHTS)
            .map((entry) =>
              entry.component
                ? `${entry.component}: ${firstLine(entry.description)}`
                : firstLine(entry.description),
            ),
        groups: groupEntries(entries),
        packages,
      };
    });
};

export const getRelease = (slug: string) => getReleases().find((release) => release.slug === slug);

export const formatReleaseDate = (date: string) =>
  new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(date));
