// Builds the website as it will be after 57 releases, and with changes that are not released, for the tests. The
// export goes to `.next/many-releases`, but the build writes over `.next`, so it runs after the real one.
// The changelogs, the changesets and the tags come from a repository made here.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const WEBSITE = fileURLToPath(new URL('..', import.meta.url));
const COMPONENTS = ['Button', 'Checkbox', 'Dialog', 'Input', 'InputNumber', 'Tooltip'];
const MINORS = 14;
const PATCHES = 4;
const DAY = 24 * 60 * 60 * 1000;

const versions = [
  ...Array.from(
    { length: MINORS * PATCHES },
    (_, index) => `0.${Math.floor(index / PATCHES) + 1}.${index % PATCHES}`,
  ),
  `0.${MINORS + 1}.0`,
];

const link = (index) => `[#${index + 1}](https://github.com/Naimikan/jarl/pull/${index + 1})`;
const thanks = 'Thanks [@Naimikan](https://github.com/Naimikan)!';

const toEntries = (version, index) => {
  if (version.endsWith('.0')) {
    const { length } = COMPONENTS;
    return `### Minor Changes

- ${link(index)} ${thanks} - Tooltip: Rename the \`data-example-attribute-with-a-long-name\` attribute.

### Patch Changes

${COMPONENTS.map((name, each) => `- ${link(index * length + each)} ${thanks} - ${name}: Fix \`${version}\`.`).join('\n')}`;
  }

  return `### Patch Changes

- ${link(index)} ${thanks} - ${COMPONENTS[index % COMPONENTS.length]}: Fix \`${version}\`.`;
};

/** The change to Button is of the same changeset as in react. The others only share its text, or not its bump. */
const toThemeEntries = (version, index) => `### Patch Changes

- ${link(index * COMPONENTS.length)} ${thanks} - Button: Fix \`${version}\`.

- ${link(index + 1)} ${thanks} - Checkbox: Fix \`${version}\`.

- ${link(index)} ${thanks} - Tooltip: Rename the \`data-example-attribute-with-a-long-name\` attribute.`;

const root = mkdtempSync(join(tmpdir(), 'jarl-releases-'));
const git = (args, date) =>
  execFileSync(
    'git',
    [
      '-c',
      'user.name=Test',
      '-c',
      'user.email=test@example.com',
      '-c',
      'tag.gpgSign=false',
      '-c',
      'commit.gpgSign=false',
      ...args,
    ],
    { cwd: root, env: { ...process.env, ...(date && { GIT_COMMITTER_DATE: date }) } },
  );

try {
  // The current version did not have Textarea, and a changeset waits for the next one.
  const react = JSON.parse(
    readFileSync(join(WEBSITE, '../../packages/react/package.json'), 'utf8'),
  );
  const { './textarea': _, ...exports } = react.exports;
  mkdirSync(join(root, 'packages/react'), { recursive: true });
  writeFileSync(join(root, 'packages/react/package.json'), JSON.stringify({ exports }));
  mkdirSync(join(root, '.changeset'));
  writeFileSync(
    join(root, '.changeset/new-textarea.md'),
    "---\n'@jarl-ui/react': minor\n---\n\nTextarea: Add the component.\n",
  );

  git(['init', '--quiet']);
  git(['add', '.']);
  git(['commit', '--quiet', '--no-verify', '--message', 'Releases']);
  versions.forEach((version, index) => {
    const date = new Date(Date.UTC(2027, 0, 1, 12) + index * 9 * DAY).toISOString();
    git(['tag', '--annotate', `@jarl-ui/react@${version}`, '--message', version], date);
  });

  if (!versions.includes(react.version)) {
    git(['tag', `@jarl-ui/react@${react.version}`]);
  }

  for (const name of ['react', 'theme']) {
    const entries = (version, index) =>
      name === 'react'
        ? toEntries(version, index)
        : version === versions.at(-1)
          ? toThemeEntries(version, index)
          : '';
    const changelog = versions.map(
      (version, index) => `## ${version}\n\n${entries(version, index)}\n`,
    );
    mkdirSync(join(root, 'packages', name), { recursive: true });
    writeFileSync(
      join(root, 'packages', name, 'CHANGELOG.md'),
      [`# @jarl-ui/${name}\n`, ...changelog.reverse()].join('\n'),
    );
  }

  execFileSync('pnpm', ['exec', 'next', 'build', '--webpack'], {
    cwd: WEBSITE,
    env: { ...process.env, JARL_RELEASES_ROOT: root, NEXT_DIST_DIR: '.next/many-releases' },
    stdio: 'inherit',
  });
} finally {
  rmSync(root, { force: true, recursive: true });
}
