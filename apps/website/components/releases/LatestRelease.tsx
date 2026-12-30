import Link from 'next/link';

import { InstallCommand } from '@/components/ui/InstallCommand';
import { formatReleaseDate, type Release } from '@/lib/releases';

import { Change } from './Change';
import { InlineMarkdown } from './InlineMarkdown';

import './LatestRelease.css';

export const LatestRelease = ({ release }: { release: Release }) => (
  <section>
    <div className="latest-release__header">
      <h2 className="latest-release__title">
        <Link href={`/docs/releases/${release.slug}`}>v{release.version}</Link>
      </h2>
      <span className="latest-release__date">
        Latest release
        {release.date && (
          <>
            , <time dateTime={release.date}>{formatReleaseDate(release.date)}</time>
          </>
        )}
      </span>
    </div>
    {release.summary && (
      <p className="release-summary">
        <InlineMarkdown>{release.summary}</InlineMarkdown>
      </p>
    )}
    <InstallCommand version={release.version} />

    {release.groups.length > 0 ? (
      <dl className="latest-release__changes">
        {release.groups.map((group) => (
          <div className="latest-release__group" key={group.name}>
            <dt>{group.name}</dt>
            {group.entries.map((entry) => (
              <dd key={`${entry.packages}-${entry.description}`}>
                <Change entry={entry} />
              </dd>
            ))}
          </div>
        ))}
      </dl>
    ) : (
      <p>This release only updates internal dependencies between the Jarl packages.</p>
    )}
  </section>
);
