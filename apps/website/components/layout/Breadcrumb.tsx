import Link from 'next/link';

import { DOCS_HOME_HREF, NAVIGATION } from '@/constants';

import './Breadcrumb.css';

export interface BreadcrumbProps {
  href: string;
}

/** Where a page with a section page above it is: `Docs / Components / Switch`. Nothing on the other pages. */
export const Breadcrumb = ({ href }: BreadcrumbProps) => {
  for (const { groups, overview } of NAVIGATION) {
    const page = groups?.flatMap((group) => group.items).find((item) => item.href === href);

    if (page && overview) {
      return (
        <nav aria-label="Breadcrumb" className="breadcrumb" data-pagefind-ignore>
          <ol className="breadcrumb__list">
            <li>
              <Link className="breadcrumb__link" href={DOCS_HOME_HREF}>
                Docs
              </Link>
            </li>
            <li>
              <Link className="breadcrumb__link" href={overview.href}>
                {overview.pageTitle ?? overview.title}
              </Link>
            </li>
            <li>
              <span aria-current="page">{page.title}</span>
            </li>
          </ol>
        </nav>
      );
    }
  }

  return null;
};
