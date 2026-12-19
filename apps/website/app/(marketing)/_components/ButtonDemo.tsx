'use client';

import { Button } from '@jarl/react/button';
import { buttonTheme } from '@jarl/theme';

/** The same buttons as the code next to them, rendered with @jarl/react and @jarl/theme. */
export const ButtonDemo = () => (
  <div className="demo__preview">
    <Button {...buttonTheme({ color: 'blue' })}>Save</Button>
    <Button {...buttonTheme({ variant: 'outline' })}>Cancel</Button>
    <Button disabled {...buttonTheme({ color: 'red', variant: 'ghost' })}>
      Delete
    </Button>
  </div>
);
