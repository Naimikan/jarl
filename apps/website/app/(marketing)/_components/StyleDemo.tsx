'use client';

import { useState } from 'react';

import { Button } from '@jarl-ui/react/button';
import { buttonTheme } from '@jarl-ui/theme';

import { DemoForm } from './DemoForm';

import '@/components/ui/Unstyled.css';

type Mode = 'none' | 'theme' | 'own';

const MODES: { description: string; label: string; mode: Mode; title: string }[] = [
  {
    description: 'The styles of the browser, with some spacing added.',
    label: 'No CSS',
    mode: 'none',
    title: 'No CSS',
  },
  {
    description: 'One import. Light and dark mode.',
    label: 'Theme',
    mode: 'theme',
    title: '@jarl-ui/theme',
  },
  {
    description: 'Plain selectors on the same HTML.',
    label: 'Your CSS',
    mode: 'own',
    title: 'Your CSS',
  },
];

/** See components/ui/Unstyled.css. */
const UNSTYLED: Record<Mode, string | undefined> = { none: 'all', own: 'theme', theme: undefined };

/** The same form with three stylesheets, one at a time. */
export const StyleDemo = () => {
  const [selected, setSelected] = useState<Mode>('theme');

  return (
    <div className="style-demo">
      <fieldset className="style-demo__modes">
        <legend className="visually-hidden">Styles</legend>
        {MODES.map(({ label, mode }) => (
          <Button
            aria-pressed={selected === mode}
            className="style-demo__mode"
            key={mode}
            onClick={() => setSelected(mode)}
            {...buttonTheme({ variant: 'ghost' })}
          >
            {label}
          </Button>
        ))}
      </fieldset>

      {MODES.map(({ description, mode, title }) => (
        <figure
          className="style-demo__item"
          data-selected={selected === mode || undefined}
          key={mode}
        >
          <figcaption className="style-demo__caption">
            <strong>{title}</strong> {description}
          </figcaption>
          <div className="style-demo__preview" data-mode={mode} data-unstyled={UNSTYLED[mode]}>
            <DemoForm />
          </div>
        </figure>
      ))}
    </div>
  );
};
