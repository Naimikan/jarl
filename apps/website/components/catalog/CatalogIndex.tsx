import Link from 'next/link';

import { getCatalogSection } from '@/lib/catalog';

import './CatalogIndex.css';

export interface CatalogIndexProps {
  /** The sidebar section to list: `Components` or `Utilities`. */
  section: string;
}

/** Every page of a sidebar section, by group, with the first sentence of each page's lead. */
export const CatalogIndex = async ({ section }: CatalogIndexProps) => {
  const { groups } = await getCatalogSection(section);
  const grouped = groups.length > 1;

  return (
    <div className="catalog-index">
      {groups.map((group) => (
        <div key={group.id}>
          {grouped && <h2 id={group.id}>{group.label}</h2>}
          <ul className="catalog-index__list">
            {group.items.map((item) => (
              <li className="catalog-index__item" key={item.href}>
                <Link href={item.href}>{item.code ? <code>{item.title}</code> : item.title}</Link>
                <p>{item.description}</p>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
};
