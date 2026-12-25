import Link from 'next/link';

import { formatReleaseDate, type Release } from '@/lib/releases';

import { InlineMarkdown } from './InlineMarkdown';

import './ReleaseTimeline.css';

export interface ReleaseTimelineProps {
  releases: Release[];
}

export const ReleaseTimeline = ({ releases }: ReleaseTimelineProps) => (
  // biome-ignore lint/a11y/noRedundantRoles: Safari drops the list semantics with `list-style: none`.
  <ol aria-label="Release timeline" className="release-timeline" role="list">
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
