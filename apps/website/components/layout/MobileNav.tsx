'use client';

import { IconMenu2, IconX } from '@tabler/icons-react';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useState } from 'react';

import { Button } from '@jarl/react/button';
import { buttonTheme } from '@jarl/theme';

import { DocsNavigation } from './DocsNavigation';
import { NavLinks } from './HeaderNavLinks';

import './MobileNav.css';

/**
 * The docs navigation on small screens: a disclosure button in the header that shows the list below it.
 * Closes on navigation and on Escape, and returns focus to the button.
 */
export const MobileNav = () => {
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
      if (event.key === 'Escape') {
        setOpened(false);
        document.getElementById(`${panelId}-button`)?.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    document.body.classList.add('mobile-nav-opened');

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.classList.remove('mobile-nav-opened');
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
      <nav aria-label="Documentation" className="mobile-nav__panel" hidden={!opened} id={panelId}>
        {/* The header hides these links on narrow screens. */}
        <div className="mobile-nav__main">
          <NavLinks />
        </div>
        <DocsNavigation />
      </nav>
    </div>
  );
};
