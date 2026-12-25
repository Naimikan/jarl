import { IconChevronDown } from '@tabler/icons-react';
import Link from 'next/link';

import { formatReleaseDate, isBreaking, type Release } from '@/lib/releases';

import './Change.css';
import './EarlierReleases.css';

/** The releases in view. The older ones are folded, so the page does not grow with each release. */
const MAX_VISIBLE = 10;

interface ReleaseTableProps {
  label: string;
  releases: Release[];
}

// Explicit roles: Safari drops table semantics when CSS changes `display`, as tables do on phones.
/* biome-ignore-start lint/a11y/noRedundantRoles: see above. */
/* biome-ignore-start lint/a11y/useSemanticElements: they are the native elements. */
const ReleaseTable = ({ label, releases }: ReleaseTableProps) => (
  <div className="table-scroll">
    <table aria-label={label} className="release-table" role="table">
      <thead role="rowgroup">
        <tr role="row">
          <th role="columnheader">Version</th>
          <th role="columnheader">Date</th>
          <th role="columnheader">Changes in</th>
        </tr>
      </thead>
      <tbody role="rowgroup">
        {releases.map(({ date, groups, slug, version }) => (
          <tr key={version} role="row">
            <th role="rowheader" scope="row">
              <Link href={`/docs/releases/${slug}`}>v{version}</Link>
            </th>
            <td data-empty={date ? undefined : ''} role="cell">
              {date && <time dateTime={date}>{formatReleaseDate(date)}</time>}
            </td>
            <td data-label="Changes in" role="cell">
              {groups.some(isBreaking) && (
                <>
                  <span className="change__breaking">Breaking</span>{' '}
                </>
              )}
              {groups.map((group) => group.name).join(', ') || 'Internal dependencies'}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
/* biome-ignore-end lint/a11y/useSemanticElements: see above. */
/* biome-ignore-end lint/a11y/noRedundantRoles: see above. */

/** Every release but the latest, newest first. */
export const EarlierReleases = ({ releases }: { releases: Release[] }) => {
  if (releases.length === 0) {
    return null;
  }

  const older = releases.slice(MAX_VISIBLE);
  const olderLabel = older.length === 1 ? '1 older release' : `${older.length} older releases`;

  return (
    <section>
      <h2 id="earlier-releases">Earlier releases</h2>
      <ReleaseTable label="Earlier releases" releases={releases.slice(0, MAX_VISIBLE)} />
      {older.length > 0 && (
        <details className="older-releases">
          <summary className="older-releases__summary">
            {olderLabel}
            <IconChevronDown aria-hidden className="older-releases__icon" size={16} />
          </summary>
          <ReleaseTable label="Older releases" releases={older} />
        </details>
      )}
    </section>
  );
};
