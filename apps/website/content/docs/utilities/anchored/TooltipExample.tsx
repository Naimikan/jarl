'use client';

import { useId } from 'react';

import { Button } from '@jarl-ui/react/button';
import { useAnchored } from '@jarl-ui/react/floating';

export const TooltipExample = () => {
  const id = useId();
  const { getFloatingProps, getTriggerProps } = useAnchored({
    id,
    delay: { open: 400 },
    openOn: ['hover', 'focus'],
    placement: 'top',
  });

  return (
    <>
      <Button {...getTriggerProps()} aria-describedby={id}>
        Save draft
      </Button>
      <div className="anchored-tooltip" role="tooltip" {...getFloatingProps()}>
        Saved drafts are kept for 30 days.
      </div>
    </>
  );
};
