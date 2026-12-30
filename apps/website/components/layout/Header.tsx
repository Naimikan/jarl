import { IconBrandGithub } from '@tabler/icons-react';
import Link from 'next/link';

import { Search } from '@/components/search/Search';
import { LogoMark } from '@/components/ui/LogoMark';
import { REPOSITORY_URL } from '@/constants';
import { HAS_UNRELEASED } from '@/lib/unreleased';
import { JARL_VERSION } from '@/lib/version';

import { DocsVersion, DocsVersionLink } from './DocsVersion';
import { NavLinks } from './HeaderNavLinks';
import { MobileNav } from './MobileNav';
import { ThemeSwitch } from './ThemeSwitch';

import './Header.css';

export const Header = () => (
  <header className="header">
    <div className="header__inner">
      <MobileNav version={<DocsVersionLink unreleased={HAS_UNRELEASED} version={JARL_VERSION} />} />

      <div className="header__start">
        <Link className="header__brand" href="/">
          <LogoMark size={36} />
          <span className="header__brand-text">
            <span className="header__name">Jarl</span>
            <span className="header__tagline">Just another React library</span>
          </span>
        </Link>
        <DocsVersion unreleased={HAS_UNRELEASED} version={JARL_VERSION} />
      </div>

      <Search />

      <nav aria-label="Main" className="header__nav">
        <DocsVersionLink unreleased={HAS_UNRELEASED} version={JARL_VERSION} />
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
