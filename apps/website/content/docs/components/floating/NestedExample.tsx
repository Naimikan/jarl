'use client';

import { Button } from '@jarl/react/button';
import { useFloating } from '@jarl/react/floating';

export const NestedExample = () => {
  const outer = useFloating();
  const inner = useFloating();

  return (
    <>
      <Button
        {...outer.triggerProps}
        aria-controls={outer.floatingProps.id}
        aria-expanded={outer.open}
        onClick={() => outer.setOpen(!outer.open)}
      >
        Open the first panel
      </Button>
      <section aria-label="First panel" className="floating-panel" {...outer.floatingProps}>
        <p>This panel opens a second one on top.</p>
        <Button
          {...inner.triggerProps}
          aria-controls={inner.floatingProps.id}
          aria-expanded={inner.open}
          onClick={() => inner.setOpen(!inner.open)}
        >
          Open the second panel
        </Button>
        <section
          aria-label="Second panel"
          className="floating-panel floating-panel--inner"
          {...inner.floatingProps}
        >
          <p>Escape or a click outside closes this one first.</p>
        </section>
      </section>
    </>
  );
};
