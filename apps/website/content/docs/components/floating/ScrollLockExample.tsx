'use client';

import { Button } from '@jarl/react/button';
import { useFloating } from '@jarl/react/floating';

const items = Array.from({ length: 30 }, (_, index) => `Item ${index + 1}`);

export const ScrollLockExample = () => {
  const { open, setOpen, floatingProps, triggerProps } = useFloating({ lockScroll: true });

  return (
    <>
      <Button
        {...triggerProps}
        aria-controls={floatingProps.id}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        Open a long list
      </Button>
      <section
        aria-label="Long list"
        className="floating-panel floating-panel--scroll"
        {...floatingProps}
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
