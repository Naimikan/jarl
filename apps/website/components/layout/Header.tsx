import { IconBrandGithub } from '@tabler/icons-react';
import Image from 'next/image';
import Link from 'next/link';

import { Search } from '@/components/search/Search';
import { BASE_PATH, REPOSITORY_URL } from '@/constants';

import { NavLinks } from './HeaderNavLinks';
import { MobileNav } from './MobileNav';
import { ThemeSwitch } from './ThemeSwitch';

import './Header.css';

export const Header = () => (
  <header className="header">
    <div className="header__inner">
      <MobileNav />

      <Link className="header__brand" href="/">
        <Image
          alt=""
          height={40}
          priority
          // 80px for 2x screens; `jarl.png` (630px) stays for social cards.
          src={`${BASE_PATH}/jarl-80.webp`}
          width={40}
        />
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
