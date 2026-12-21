'use client';

import { Button } from '@jarl/react/button';
import { useFloating } from '@jarl/react/floating';

export const AnimatedExample = () => {
  const { open, setOpen, floatingProps, triggerProps } = useFloating();

  return (
    <>
      <Button
        {...triggerProps}
        aria-controls={floatingProps.id}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        Animated panel
      </Button>
      <section
        aria-label="Animated panel"
        className="floating-panel floating-panel--animated"
        {...floatingProps}
      >
        <p>It fades and grows in, and fades out before it is hidden.</p>
        <Button onClick={() => setOpen(false)}>Close</Button>
      </section>
    </>
  );
};
