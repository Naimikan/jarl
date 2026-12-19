import { IconArrowLeft, IconArrowRight } from '@tabler/icons-react';
import Link from 'next/link';

import { NAVIGATION } from '@/constants';

import './PageNavigation.css';

export interface PageNavigationProps {
  href: string;
}

/** Previous and next docs pages, in sidebar order. */
export const PageNavigation = ({ href }: PageNavigationProps) => {
  const pages = NAVIGATION.flatMap((section) => section.items);
  const index = pages.findIndex((page) => page.href === href);
  const previous = index > 0 ? pages[index - 1] : undefined;
  const next = index >= 0 ? pages[index + 1] : undefined;

  if (!(previous || next)) {
    return null;
  }

  return (
    <nav aria-label="Previous and next pages" className="page-nav" data-pagefind-ignore>
      {previous && (
        <Link className="page-nav__link" href={previous.href} rel="prev">
          <span className="page-nav__label">
            <IconArrowLeft aria-hidden size={16} /> Previous
          </span>
          <span className="page-nav__title">{previous.title}</span>
        </Link>
      )}
      {next && (
        <Link className="page-nav__link page-nav__link--next" href={next.href} rel="next">
          <span className="page-nav__label">
            Next <IconArrowRight aria-hidden size={16} />
          </span>
          <span className="page-nav__title">{next.title}</span>
        </Link>
      )}
    </nav>
  );
};
