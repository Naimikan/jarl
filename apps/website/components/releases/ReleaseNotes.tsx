import { type ChangeEntry, formatReleaseDate, type Release } from '@/lib/releases';
import { InlineMarkdown } from './InlineMarkdown';

import './ReleaseNotes.css';

export const toGroupId = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const Entry = ({ entry }: { entry: ChangeEntry }) => (
  <li className="release-notes__entry">
    {entry.type === 'major' && <span className="release-notes__breaking">Breaking</span>}
    {entry.package !== '@jarl/react' && (
      <span className="release-notes__package">{entry.package.replace('@jarl/', '')}</span>
    )}
    <InlineMarkdown>{entry.description}</InlineMarkdown>
    {entry.pullRequest ? (
      <>
        {' '}
        (<a href={entry.pullRequest.url}>#{entry.pullRequest.number}</a>)
      </>
    ) : (
      entry.commit && (
        <>
          {' '}
          (
          <a href={entry.commit.url}>
            <code>{entry.commit.hash}</code>
          </a>
          )
        </>
      )
    )}
  </li>
);

/** The full notes of one release, grouped by component. */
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

    {release.groups.map((group) => (
      <section aria-labelledby={toGroupId(group.name)} key={group.name}>
        <h2 id={toGroupId(group.name)}>{group.name}</h2>
        <ul>
          {group.entries.map((entry) => (
            <Entry entry={entry} key={`${entry.package}-${entry.description}`} />
          ))}
        </ul>
      </section>
    ))}

    {release.groups.length === 0 && (
      <p>This release only updates internal dependencies between the Jarl packages.</p>
    )}
  </>
);
