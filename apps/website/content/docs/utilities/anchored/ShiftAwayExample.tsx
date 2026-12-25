'use client';

import { useId } from 'react';

import { Button } from '@jarl-ui/react/button';
import { type AnchoredPlacement, useAnchored } from '@jarl-ui/react/floating';

const placements: AnchoredPlacement[] = ['top', 'right', 'bottom', 'left'];

const ShiftAway = ({ placement }: { placement: AnchoredPlacement }) => {
  const id = useId();
  const { getFloatingProps, getTriggerProps } = useAnchored({
    id,
    openOn: ['hover', 'focus', 'click'],
    placement,
  });

  return (
    <>
      <Button {...getTriggerProps()} aria-describedby={id}>
        {placement}
      </Button>
      <div
        {...getFloatingProps({ className: 'anchored-tooltip anchored-shift-away' })}
        role="tooltip"
      >
        Shifts away from the trigger
      </div>
    </>
  );
};

export const ShiftAwayExample = () => (
  <div className="anchored-row">
    {placements.map((placement) => (
      <ShiftAway key={placement} placement={placement} />
    ))}
  </div>
);
