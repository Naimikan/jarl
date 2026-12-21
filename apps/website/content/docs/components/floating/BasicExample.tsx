'use client';

import { Button } from '@jarl/react/button';
import { useFloating } from '@jarl/react/floating';

export const BasicExample = () => {
  const { open, setOpen, floatingProps, triggerProps } = useFloating();

  return (
    <>
      <Button
        {...triggerProps}
        aria-controls={floatingProps.id}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        Shortcuts
      </Button>
      <section aria-label="Keyboard shortcuts" className="floating-panel" {...floatingProps}>
        <p>Press Escape or click outside to close.</p>
        <Button onClick={() => setOpen(false)}>Close</Button>
      </section>
    </>
  );
};
