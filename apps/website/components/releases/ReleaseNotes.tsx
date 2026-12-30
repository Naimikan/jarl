import { formatReleaseDate, type Release } from '@/lib/releases';

import { Change } from './Change';
import { InlineMarkdown } from './InlineMarkdown';

import './ReleaseNotes.css';

export const toGroupId = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const ReleaseNotes = ({ release }: { release: Release }) => (
  <>
    <h1>v{release.version}</h1>
    <p className="release-notes__meta">
      {release.date && <time dateTime={release.date}>{formatReleaseDate(release.date)}</time>}
      {release.packages.map((pkg) => (
        <span key={pkg.name}>
          {pkg.name} <code>{pkg.version}</code>
        </span>
      ))}
    </p>
    {release.summary && (
      <p className="release-summary">
        <InlineMarkdown>{release.summary}</InlineMarkdown>
      </p>
    )}

    {release.groups.map((group) => (
      <section key={group.name}>
        <h2 id={toGroupId(group.name)}>{group.name}</h2>
        <ul>
          {group.entries.map((entry) => (
            <li className="release-notes__entry" key={`${entry.packages}-${entry.description}`}>
              <Change entry={entry} />
            </li>
          ))}
        </ul>
      </section>
    ))}

    {release.groups.length === 0 && (
      <p>This release only updates internal dependencies between the Jarl packages.</p>
    )}
  </>
);
