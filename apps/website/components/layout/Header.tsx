import { IconBrandGithub } from '@tabler/icons-react';
import Image from 'next/image';
import Link from 'next/link';

import { isProduction, REPOSITORY_URL } from '@/constants';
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
          src={isProduction ? 'https://naimikan.github.io/jarl/jarl.png' : '/jarl.png'}
          width={40}
        />
        <span className="header__brand-text">
          <span className="header__name">Jarl</span>
          <span className="header__tagline">Just another React library</span>
        </span>
      </Link>

      <nav aria-label="Main" className="header__nav">
        <NavLinks />
      </nav>

      <div className="header__actions">
        <ThemeSwitch />
        <a
          aria-label="Jarl on GitHub"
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
