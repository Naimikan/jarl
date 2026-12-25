import Link from 'next/link';

import { formatReleaseDate, type Release } from '@/lib/releases';
import { JARL_VERSION } from '@/lib/version';

import { InlineMarkdown } from './InlineMarkdown';

import './ReleaseTimeline.css';

export interface ReleaseTimelineProps {
  releases: Release[];
}

export const ReleaseTimeline = ({ releases }: ReleaseTimelineProps) => {
  if (releases.length === 0) {
    return (
      <div className="release-empty">
        <p className="release-empty__title">Pre-release</p>
        <p>
          Jarl is not on npm yet. The first release will publish <code>@jarl-ui/react</code> and{' '}
          <code>@jarl-ui/theme</code> as <code>v{JARL_VERSION}</code>; from then on, the notes for
          each version appear here. Until 1.0, a minor version can include breaking changes.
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
