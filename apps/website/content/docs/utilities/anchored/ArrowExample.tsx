'use client';

import { useId } from 'react';

import { Button } from '@jarl-ui/react/button';
import { type AnchoredPlacement, useAnchored } from '@jarl-ui/react/floating';

const placements: AnchoredPlacement[] = ['top-start', 'right', 'bottom-end', 'left-end'];

const WithArrow = ({ placement }: { placement: AnchoredPlacement }) => {
  const id = useId();
  const { getFloatingProps, getTriggerProps, open } = useAnchored({
    id,
    openOn: 'click',
    placement,
  });

  return (
    <>
      <Button {...getTriggerProps()} aria-controls={id} aria-expanded={open}>
        {placement}
      </Button>
      <div {...getFloatingProps({ className: 'anchored-panel anchored-arrow' })}>
        <p>The arrow points at the trigger.</p>
      </div>
    </>
  );
};

export const ArrowExample = () => (
  <div className="anchored-row">
    {placements.map((placement) => (
      <WithArrow key={placement} placement={placement} />
    ))}
  </div>
);
