'use client';

import { useId } from 'react';

import { Button } from '@jarl-ui/react/button';
import { useFloating } from '@jarl-ui/react/floating';

export const NestedExample = () => {
  const outerId = useId();
  const innerId = useId();
  const outer = useFloating({ id: outerId, initialFocus: 'first' });
  const inner = useFloating({ id: innerId, initialFocus: 'first' });

  return (
    <>
      <Button
        {...outer.getTriggerProps({ onClick: () => outer.setOpen(!outer.open) })}
        aria-controls={outerId}
        aria-expanded={outer.open}
      >
        Open the first panel
      </Button>
      <section aria-label="First panel" className="floating-panel" {...outer.getFloatingProps()}>
        <p>This panel opens a second one on top.</p>
        <Button
          {...inner.getTriggerProps({ onClick: () => inner.setOpen(!inner.open) })}
          aria-controls={innerId}
          aria-expanded={inner.open}
        >
          Open the second panel
        </Button>
        <section
          aria-label="Second panel"
          className="floating-panel floating-panel--inner"
          {...inner.getFloatingProps()}
        >
          <p>Escape closes this one first. A click on the page closes both.</p>
        </section>
      </section>
    </>
  );
};
