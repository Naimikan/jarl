'use client';

import { IconMoon, IconSun } from '@tabler/icons-react';
import { useSyncExternalStore } from 'react';

import { Button } from '@jarl-ui/react/button';
import { buttonTheme } from '@jarl-ui/theme';

import { getTheme, setTheme, subscribeToTheme } from '@/lib/theme';

// The server cannot know the visitor's scheme: the button stays disabled until hydration.
const getServerTheme = () => undefined;

export const ThemeSwitch = () => {
  const theme = useSyncExternalStore(subscribeToTheme, getTheme, getServerTheme);

  return (
    <Button
      aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      className="header__icon-button"
      disabled={!theme}
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      {...buttonTheme({ variant: 'ghost' })}
    >
      {theme === 'dark' ? <IconSun aria-hidden size={20} /> : <IconMoon aria-hidden size={20} />}
    </Button>
  );
};
