/**
 * Releases parsed at build time from the packages' CHANGELOG.md files. A hand-written summary, one paragraph
 * before the changes, lives in `content/releases/<version>.md`: a release with breaking changes needs it.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** The packages shown in the releases, in display order. */
const PACKAGES = [
  { name: '@jarl-ui/react', dir: 'packages/react' },
  { name: '@jarl-ui/theme', dir: 'packages/theme' },
] as const;

const WEBSITE_ROOT = process.cwd();
/** Where the changelogs, the changesets and the tags are. The tests build the page from a repository of their own. */
export const REPO_ROOT = process.env.JARL_RELEASES_ROOT ?? join(WEBSITE_ROOT, '..', '..');
const SUMMARIES_DIR = join(WEBSITE_ROOT, 'content', 'releases');

export const GENERAL_GROUP = 'General changes';

export type ChangeType = 'major' | 'minor' | 'patch';

export interface ChangeEntry {
  author?: { name: string; url: string };
  /** Until 1.0 a breaking change is released as minor, and everything else as patch. */
  breaking: boolean;
  commit?: { hash: string; url: string };
  /** The component named at the start of the description (`Button: ...`). */
  component?: string;
  /** The description, in Markdown, without the component prefix. */
  description: string;
  /** The packages it changes, in display order. */
  packages: string[];
  pullRequest?: { number: string; url: string };
  type: ChangeType;
}

export interface PackageVersion {
  /** Internal dependencies bumped in this version, e.g. `@jarl-ui/theme@0.1.1`. */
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
  /** The ones with breaking changes first, then "General changes" and the components by name. */
  groups: ChangeGroup[];
  /** Packages released in this version. */
  packages: PackageVersion[];
  /** URL segment: `v0-2-0`. */
  slug: string;
  /** What the release brings, in one paragraph of Markdown. */
  summary?: string;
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
  const entry: ChangeEntry = {
    breaking: type === 'major',
    description: raw.trim(),
    type,
    packages: [pkg],
  };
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

  // The first version has nothing earlier to break.
  for (const { entries, version } of versions.slice(0, -1)) {
    for (const entry of entries) {
      entry.breaking ||= version.startsWith('0.') && entry.type === 'minor';
    }
  }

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

/**
 * The creation dates of the tags `changeset publish` adds, by tag (`@jarl-ui/react@0.2.0`). One command for
 * them all: every release page needs every release.
 */
const readTagDates = (): Map<string, string> => {
  try {
    const output = execFileSync(
      'git',
      ['for-each-ref', '--format=%(refname:lstrip=2) %(creatordate:short)', 'refs/tags/@jarl-ui/'],
      { cwd: REPO_ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    ).trim();

    return new Map(output.split('\n').map((line) => line.split(' ') as [string, string]));
  } catch {
    return new Map();
  }
};

const readSummary = (version: string): string | undefined => {
  const file = join(SUMMARIES_DIR, `${version}.md`);

  return existsSync(file) ? readFileSync(file, 'utf8').trim() : undefined;
};

export const isBreaking = (group: ChangeGroup) => group.entries.some((entry) => entry.breaking);

const compareGroups = (a: ChangeGroup, b: ChangeGroup) =>
  Number(isBreaking(b)) - Number(isBreaking(a)) ||
  Number(b.name === GENERAL_GROUP) - Number(a.name === GENERAL_GROUP) ||
  a.name.localeCompare(b.name);

/**
 * A changeset of both packages is an entry in the changelog of each one: here it is a single change. Not when
 * it breaks only one of them, nor for the entries with no link, which could be two changes with the same text.
 */
const mergeEntries = (entries: ChangeEntry[]): ChangeEntry[] => {
  const merged = new Map<unknown, ChangeEntry>();

  for (const entry of entries) {
    const { commit, component, description, pullRequest, type } = entry;
    const url = pullRequest?.url ?? commit?.url;
    const key = url ? JSON.stringify([url, type, component, description]) : entry;
    const first = merged.get(key);

    merged.set(key, first ? { ...first, packages: [...first.packages, ...entry.packages] } : entry);
  }

  return [...merged.values()];
};

const groupEntries = (entries: ChangeEntry[]): ChangeGroup[] => {
  const groups = new Map<string, ChangeEntry[]>();

  for (const entry of entries) {
    const name = entry.component ?? GENERAL_GROUP;
    groups.set(name, [...(groups.get(name) ?? []), entry]);
  }

  return [...groups.entries()]
    .map(([name, groupEntries]) => ({
      name,
      entries: groupEntries.sort((x, y) => TYPE_ORDER[x.type] - TYPE_ORDER[y.type]),
    }))
    .sort(compareGroups);
};

/** Every release, newest first. */
export const getReleases = (): Release[] => {
  const tagDates = readTagDates();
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
      const entries = mergeEntries(packages.flatMap((each) => each.entries));

      return {
        version,
        slug: toReleaseSlug(version),
        date: packages.map((each) => tagDates.get(`${each.name}@${version}`)).find(Boolean),
        summary: readSummary(version),
        groups: groupEntries(entries),
        packages,
      };
    });
};

export const getRelease = (slug: string) => getReleases().find((release) => release.slug === slug);

export const formatReleaseDate = (date: string) =>
  new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(date));
