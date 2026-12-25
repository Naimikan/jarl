'use client';

import { type ReactNode, useState } from 'react';

import { Button } from '@jarl-ui/react/button';
import { buttonTheme } from '@jarl-ui/theme';

type Mode = 'unstyled' | 'themed' | 'custom';

const MODES: { mode: Mode; label: string }[] = [
  { mode: 'unstyled', label: 'Unstyled' },
  { mode: 'themed', label: 'Themed' },
  { mode: 'custom', label: 'Custom CSS' },
];

export interface ButtonDemoProps {
  /** The code of each mode, highlighted at build time (see `code/*.mdx`). */
  code: Record<Mode, ReactNode>;
}

export const ButtonDemo = ({ code }: ButtonDemoProps) => {
  const [mode, setMode] = useState<Mode>('themed');
  const themed = mode === 'themed';

  return (
    <>
      <div className="demo__toolbar">
        <fieldset className="demo__modes">
          <legend className="visually-hidden">Styles</legend>
          {MODES.map((item) => (
            <Button
              aria-pressed={mode === item.mode}
              className="demo__mode"
              key={item.mode}
              onClick={() => setMode(item.mode)}
              {...buttonTheme({ variant: 'ghost' })}
            >
              {item.label}
            </Button>
          ))}
        </fieldset>
      </div>

      <div className="demo__preview" data-mode={mode}>
        <Button {...(themed && buttonTheme({ color: 'blue' }))}>Save</Button>
        <Button {...(themed && buttonTheme({ variant: 'outline' }))}>Cancel</Button>
        <Button disabled>Archive</Button>
        <Button {...(themed && buttonTheme({ color: 'red', variant: 'ghost' }))}>Delete</Button>
      </div>

      {/* Every panel stays laid out, so the box keeps the height of the longest one when the mode changes. */}
      <div className="demo__code">
        {MODES.map((item) => (
          <div data-active={mode === item.mode || undefined} key={item.mode}>
            {code[item.mode]}
          </div>
        ))}
      </div>
    </>
  );
};
