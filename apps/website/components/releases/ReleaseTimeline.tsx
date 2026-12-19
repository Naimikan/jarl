import Link from 'next/link';

import { formatReleaseDate, type Release } from '@/lib/releases';
import { JARL_VERSION } from '@/lib/version';
import { InlineMarkdown } from './InlineMarkdown';

import './ReleaseTimeline.css';

export interface ReleaseTimelineProps {
  releases: Release[];
}

/** Every release as a card on a vertical timeline, newest first, linking to its full notes. */
export const ReleaseTimeline = ({ releases }: ReleaseTimelineProps) => {
  if (releases.length === 0) {
    return (
      <div className="release-empty">
        <p className="release-empty__title">No releases yet</p>
        <p>
          The current version is <code>v{JARL_VERSION}</code>. Release notes will appear here after
          the first release made with changesets.
        </p>
      </div>
    );
  }

  return (
    <ol aria-label="Release timeline" className="release-timeline">
      {releases.map((release, index) => (
        <li className="release-timeline__item" key={release.version}>
          <article className="release-card">
            {release.date && (
              <time className="release-card__date" dateTime={release.date}>
                {formatReleaseDate(release.date)}
              </time>
            )}
            <h2 className="release-card__title">
              <Link href={`/docs/releases/${release.slug}`}>v{release.version}</Link>
              {index === 0 && <span className="release-card__latest">Latest</span>}
            </h2>
            {release.highlights.length > 0 && (
              <ul className="release-card__highlights">
                {release.highlights.map((highlight) => (
                  <li key={highlight}>
                    <InlineMarkdown>{highlight}</InlineMarkdown>
                  </li>
                ))}
              </ul>
            )}
          </article>
        </li>
      ))}
    </ol>
  );
};
