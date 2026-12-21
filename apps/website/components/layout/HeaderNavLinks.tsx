'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { DOCS_HOME_HREF } from '@/constants';

const NAV_ITEMS = [{ title: 'Docs', href: DOCS_HOME_HREF, section: '/docs' }];

export const NavLinks = () => {
  const pathname = usePathname().replace(/\/$/, '');

  // `page` only on the page the link points to; elsewhere in its section, `true`, so screen readers
  // do not announce a link to another page as the current one.
  const current = (item: (typeof NAV_ITEMS)[number]) => {
    if (pathname === item.href) {
      return 'page';
    }
    return pathname.startsWith(item.section) ? 'true' : undefined;
  };

  return NAV_ITEMS.map((item) => (
    <Link
      aria-current={current(item)}
      className="header__nav-link"
      href={item.href}
      key={item.href}
    >
      {item.title}
    </Link>
  ));
};
