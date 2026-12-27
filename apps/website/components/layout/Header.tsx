import { IconBrandGithub } from '@tabler/icons-react';
import Link from 'next/link';

import { Search } from '@/components/search/Search';
import { LogoMark } from '@/components/ui/LogoMark';
import { REPOSITORY_URL } from '@/constants';

import { NavLinks } from './HeaderNavLinks';
import { MobileNav } from './MobileNav';
import { ThemeSwitch } from './ThemeSwitch';

import './Header.css';

export const Header = () => (
  <header className="header">
    <div className="header__inner">
      <MobileNav />

      <Link className="header__brand" href="/">
        <LogoMark size={36} />
        <span className="header__brand-text">
          <span className="header__name">Jarl</span>
          <span className="header__tagline">Just another React library</span>
        </span>
      </Link>

      <Search />

      <nav aria-label="Main" className="header__nav">
        <NavLinks />
      </nav>

      <div className="header__actions">
        <ThemeSwitch />
        <a
          aria-label="Jarl on GitHub (opens in a new tab)"
          className="jarl-button header__icon-button"
          data-variant="ghost"
          href={REPOSITORY_URL}
          rel="noreferrer"
          target="_blank"
        >
          <IconBrandGithub aria-hidden size={20} />
        </a>
      </div>
    </div>
  </header>
);
