'use client';

import { useState } from 'react';

import { Button } from '@jarl/react/button';
import { buttonTheme } from '@jarl/theme';

const CODE = {
  unstyled: `import { Button } from '@jarl/react/button';

<Button>Save</Button>
<Button>Cancel</Button>
<Button disabled>Delete</Button>`,
  themed: `import { Button } from '@jarl/react/button';
import { buttonTheme } from '@jarl/theme';

<Button {...buttonTheme({ color: 'blue' })}>
  Save
</Button>
<Button {...buttonTheme({ variant: 'outline' })}>
  Cancel
</Button>
<Button
  disabled
  {...buttonTheme({ color: 'red', variant: 'ghost' })}
>
  Delete
</Button>`,
} as const;

type Mode = keyof typeof CODE;

const MODES: { mode: Mode; label: string }[] = [
  { mode: 'unstyled', label: 'Unstyled' },
  { mode: 'themed', label: 'Themed' },
];

export const ButtonDemo = () => {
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
        <Button disabled {...(themed && buttonTheme({ color: 'red', variant: 'ghost' }))}>
          Delete
        </Button>
      </div>

      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: a scrollable region must be reachable by keyboard (WCAG 2.1.1). */}
      <pre className="demo__code" tabIndex={0}>
        <code>{CODE[mode]}</code>
      </pre>
    </>
  );
};
