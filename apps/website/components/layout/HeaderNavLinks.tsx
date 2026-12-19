'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { NAVIGATION } from '@/constants';

const defaultDocsUrl = NAVIGATION.find((each) => each.label === 'Get Started')?.items[0].href;

const NAV_ITEMS = [
  { title: 'Docs', href: defaultDocsUrl ?? '/', section: '/docs' },
  { title: 'Guides', href: '/guides', section: '/guides' },
];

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
