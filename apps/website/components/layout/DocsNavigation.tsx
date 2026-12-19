'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { NAVIGATION } from '@/constants';

import './DocsNavigation.css';

const normalize = (path: string) => (path.endsWith('/') ? path.slice(0, -1) : path);

/** The list of docs pages, shared by the sidebar and the mobile menu. */
export const DocsNavigation = () => {
  const pathname = normalize(usePathname());

  return (
    <ul className="docs-nav">
      {NAVIGATION.map((section) => (
        <li className="docs-nav__section" key={section.label}>
          <span className="docs-nav__title">{section.label}</span>
          <ul className="docs-nav__items">
            {section.items.map((item) => (
              <li key={item.href}>
                <Link
                  aria-current={pathname === item.href ? 'page' : undefined}
                  className="docs-nav__link"
                  href={item.href}
                >
                  {item.title}
                </Link>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
};
