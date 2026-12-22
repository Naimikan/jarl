'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useId } from 'react';

import { NAVIGATION, type NavigationItem } from '@/constants';

import './DocsNavigation.css';

const normalize = (path: string) => (path.endsWith('/') ? path.slice(0, -1) : path);

// The sidebar scrolls on its own: a page deep in the list loads with its link in view. `container`
// keeps the page itself from scrolling where the browser supports it; elsewhere the sticky sidebar is
// already in view, so only the sidebar moves.
export const scrollIntoList = (link: HTMLElement | null | undefined) => {
  link?.scrollIntoView({ block: 'nearest', container: 'nearest' } as ScrollIntoViewOptions);
};

interface NavigationLinkProps {
  item: NavigationItem;
  pathname: string;
}

const NavigationLink = ({ item, pathname }: NavigationLinkProps) => {
  const current = pathname === item.href;

  return (
    <Link
      aria-current={current ? 'page' : undefined}
      className="docs-nav__link"
      data-code={item.code || undefined}
      href={item.href}
      ref={current ? scrollIntoList : undefined}
    >
      {item.title}
    </Link>
  );
};

interface NavigationLinksProps {
  items: NavigationItem[];
  labelledBy: string;
  pathname: string;
}

const NavigationLinks = ({ items, labelledBy, pathname }: NavigationLinksProps) => (
  <ul aria-labelledby={labelledBy} className="docs-nav__items">
    {items.map((item) => (
      <li key={item.href}>
        <NavigationLink item={item} pathname={pathname} />
      </li>
    ))}
  </ul>
);

export const DocsNavigation = () => {
  const pathname = normalize(usePathname());
  const id = useId();

  return (
    <ul className="docs-nav">
      {NAVIGATION.map((section, sectionIndex) => {
        const sectionId = `${id}-${sectionIndex}`;

        return (
          <li className="docs-nav__section" key={section.label}>
            <span className="docs-nav__title" id={sectionId}>
              {section.label}
            </span>
            {section.items ? (
              <NavigationLinks
                items={section.overview ? [section.overview, ...section.items] : section.items}
                labelledBy={sectionId}
                pathname={pathname}
              />
            ) : (
              <ul aria-labelledby={sectionId} className="docs-nav__groups">
                {section.overview && (
                  <li>
                    <NavigationLink item={section.overview} pathname={pathname} />
                  </li>
                )}
                {section.groups.map((group, groupIndex) => {
                  const groupId = `${sectionId}-${groupIndex}`;

                  return (
                    <li className="docs-nav__group" key={group.label}>
                      <span className="docs-nav__group-title" id={groupId}>
                        {group.label}
                      </span>
                      <NavigationLinks
                        items={group.items}
                        labelledBy={groupId}
                        pathname={pathname}
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
};
