'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { DOCS_HOME_HREF } from '@/constants';

const NAV_ITEMS = [{ title: 'Docs', href: DOCS_HOME_HREF, section: '/docs' }];

export const NavLinks = () => {
  const pathname = usePathname();

  return NAV_ITEMS.map((item) => (
    <Link
      aria-current={pathname.startsWith(item.section) ? 'page' : undefined}
      className="header__nav-link"
      href={item.href}
      key={item.href}
    >
      {item.title}
    </Link>
  ));
};
