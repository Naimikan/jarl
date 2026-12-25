'use client';

import { useId } from 'react';

import { Button } from '@jarl-ui/react/button';
import { useFloating } from '@jarl-ui/react/floating';

export const AnimatedExample = () => {
  const id = useId();
  const { open, setOpen, getFloatingProps, getTriggerProps } = useFloating({
    id,
    initialFocus: 'first',
  });

  return (
    <>
      <Button
        {...getTriggerProps({ onClick: () => setOpen(!open) })}
        aria-controls={id}
        aria-expanded={open}
      >
        Animated panel
      </Button>
      <section
        aria-label="Animated panel"
        className="floating-panel floating-panel--animated"
        {...getFloatingProps()}
      >
        <p>It fades and grows in, and fades out before it is hidden.</p>
        <Button onClick={() => setOpen(false)}>Close</Button>
      </section>
    </>
  );
};
