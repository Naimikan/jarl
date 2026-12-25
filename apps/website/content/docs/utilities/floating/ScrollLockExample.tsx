'use client';

import { useId, useRef } from 'react';

import { Button } from '@jarl-ui/react/button';
import { useFloating } from '@jarl-ui/react/floating';

const items = Array.from({ length: 30 }, (_, index) => `Item ${index + 1}`);

export const ScrollLockExample = () => {
  const id = useId();
  const panelRef = useRef<HTMLElement>(null);
  const { open, setOpen, getFloatingProps, getTriggerProps } = useFloating({
    id,
    initialFocus: panelRef,
    lockScroll: true,
  });

  return (
    <>
      <Button
        {...getTriggerProps({ onClick: () => setOpen(!open) })}
        aria-controls={id}
        aria-expanded={open}
      >
        Open a long list
      </Button>
      <section
        aria-label="Long list"
        className="floating-panel floating-panel--scroll"
        {...getFloatingProps({ ref: panelRef })}
      >
        <p>The page behind does not scroll. This list does.</p>
        <ul>
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <Button onClick={() => setOpen(false)}>Close</Button>
      </section>
    </>
  );
};
