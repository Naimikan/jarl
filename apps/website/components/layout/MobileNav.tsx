'use client';

import { IconMenu2, IconX } from '@tabler/icons-react';
import { usePathname } from 'next/navigation';
import { type ReactNode, useEffect, useId, useState } from 'react';

import { Button } from '@jarl-ui/react/button';
import { buttonTheme } from '@jarl-ui/theme';

import { DocsNavigation, scrollIntoList } from './DocsNavigation';
import { NavLinks } from './HeaderNavLinks';

import './MobileNav.css';

export interface MobileNavProps {
  /** The version of the docs, where the header has no room for it. */
  version: ReactNode;
}

export const MobileNav = ({ version }: MobileNavProps) => {
  const [opened, setOpened] = useState(false);
  const pathname = usePathname();
  const panelId = useId();

  // biome-ignore lint/correctness/useExhaustiveDependencies: close whenever the route changes
  useEffect(() => {
    setOpened(false);
  }, [pathname]);

  useEffect(() => {
    if (!opened) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      // A layer above, such as the search, has handled it.
      if (event.key === 'Escape' && !event.defaultPrevented) {
        setOpened(false);
        document.getElementById(`${panelId}-button`)?.focus();
      }
    };

    // The panel covers the page: everything outside the header leaves the tab order and the
    // accessibility tree while it is open. Next's route announcer stays live, since following a
    // link closes the menu.
    const header = document.getElementById(`${panelId}-button`)?.closest('header');
    const covered = [...document.body.children].filter(
      (element): element is HTMLElement =>
        element instanceof HTMLElement &&
        element !== header &&
        element.localName !== 'next-route-announcer' &&
        !element.inert,
    );

    document.addEventListener('keydown', onKeyDown);
    document.body.classList.add('mobile-nav-opened');
    for (const element of covered) {
      element.inert = true;
    }

    // The link of the current page mounted while the panel was hidden, so it could not scroll then.
    // The class leaves out the header's Docs link, which is also the current page.
    scrollIntoList(
      document
        .getElementById(panelId)
        ?.querySelector<HTMLElement>('.docs-nav__link[aria-current="page"]'),
    );

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.classList.remove('mobile-nav-opened');
      for (const element of covered) {
        element.inert = false;
      }
    };
  }, [opened, panelId]);

  return (
    <div className="mobile-nav">
      <Button
        aria-controls={panelId}
        aria-expanded={opened}
        aria-label="Menu"
        className="header__icon-button"
        id={`${panelId}-button`}
        onClick={() => setOpened((value) => !value)}
        {...buttonTheme({ variant: 'ghost' })}
      >
        {opened ? <IconX aria-hidden size={20} /> : <IconMenu2 aria-hidden size={20} />}
      </Button>
      {/* Firefox makes an element that scrolls a Tab stop with no name, even with links inside. */}
      <nav
        aria-label="Documentation"
        className="mobile-nav__panel"
        hidden={!opened}
        id={panelId}
        tabIndex={-1}
      >
        <div className="mobile-nav__main">
          <NavLinks />
          {version}
        </div>
        <DocsNavigation />
      </nav>
    </div>
  );
};
