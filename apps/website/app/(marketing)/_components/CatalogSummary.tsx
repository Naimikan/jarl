import Link from 'next/link';
import { Fragment } from 'react';

import { type CatalogGroup, getCatalogSection } from '@/lib/catalog';

// How many names a group shows before "and N more": the summary keeps its size as the catalog grows.
const SHOWN = 3;

const Names = ({ group }: { group: CatalogGroup }) => {
  const shown = group.items.slice(0, SHOWN);
  const rest = group.items.length - shown.length;

  return (
    <p>
      {shown.map((item, index) => (
        <Fragment key={item.href}>
          {index > 0 && ', '}
          {item.code ? <code>{item.title}</code> : item.title}
        </Fragment>
      ))}
      {rest > 0 && ` and ${rest} more`}
    </p>
  );
};

/** The groups of the Components and Utilities overview pages, with what each one holds. */
export const CatalogSummary = async () => {
  const sections = await Promise.all([
    getCatalogSection('Components'),
    getCatalogSection('Utilities'),
  ]);
  const tiles = sections.flatMap((section) =>
    section.groups.map((group) => ({
      ...group,
      unit: section.label === 'Utilities' ? 'hook' : 'component',
      href:
        section.groups.length > 1 ? `${section.overview.href}#${group.id}` : section.overview.href,
    })),
  );

  return (
    <section aria-labelledby="home-components" className="home__components">
      <h2 id="home-components">Components and utilities</h2>
      <ul className="home__groups">
        {tiles.map((tile) => (
          <li key={tile.href}>
            <Link href={tile.href}>{tile.label}</Link>
            <span className="home__count">
              {tile.items.length} {tile.unit}
              {tile.items.length === 1 ? '' : 's'}
            </span>
            <Names group={tile} />
          </li>
        ))}
      </ul>
    </section>
  );
};
