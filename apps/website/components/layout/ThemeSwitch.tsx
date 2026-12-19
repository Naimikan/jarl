'use client';

import { IconMoon, IconSun } from '@tabler/icons-react';
import { useEffect, useState } from 'react';

import { Button } from '@jarl/react/button';
import { buttonTheme } from '@jarl/theme';

export type StoredTheme = 'light' | 'dark' | undefined;

export const ThemeSwitch = () => {
  const [themeSelected, setThemeSelected] = useState<StoredTheme>(undefined);

  useEffect(() => {
    const storedTheme = window.localStorage.getItem('theme') as StoredTheme;
    const theme = document.documentElement.getAttribute('data-theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

    if (storedTheme) {
      document.documentElement.setAttribute('data-theme', storedTheme);
      setThemeSelected(storedTheme);
    } else {
      const isDark = theme === 'dark' || (!theme && prefersDark);

      window.localStorage.setItem('theme', isDark ? 'dark' : 'light');

      setThemeSelected(isDark ? 'dark' : 'light');
    }
  }, []);

  const toggleTheme = () => {
    const newValue = themeSelected === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newValue);
    window.localStorage.setItem('theme', newValue);

    setThemeSelected(newValue);
  };

  return (
    <Button
      aria-label={themeSelected === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      className="header__icon-button"
      disabled={!themeSelected}
      onClick={toggleTheme}
      {...buttonTheme({ variant: 'ghost' })}
    >
      {themeSelected === 'dark' ? (
        <IconSun aria-hidden size={20} />
      ) : (
        <IconMoon aria-hidden size={20} />
      )}
    </Button>
  );
};
