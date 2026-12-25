'use client';

import { useId } from 'react';

import { Button } from '@jarl-ui/react/button';
import { useAnchored } from '@jarl-ui/react/floating';

export const PopoverExample = () => {
  const id = useId();
  const titleId = useId();
  const { open, setOpen, getFloatingProps, getTriggerProps } = useAnchored({
    closeOnFocusOut: true,
    id,
    initialFocus: 'first',
    openOn: 'click',
    placement: 'bottom-start',
  });

  return (
    <>
      <Button {...getTriggerProps()} aria-controls={id} aria-expanded={open} aria-haspopup="dialog">
        Share
      </Button>
      <div
        aria-labelledby={titleId}
        className="anchored-panel"
        role="dialog"
        {...getFloatingProps()}
      >
        <h3 className="anchored-panel__title" id={titleId}>
          Share this page
        </h3>
        <p>Anyone with the link can view it.</p>
        <Button onClick={() => setOpen(false)}>Copy link</Button>
      </div>
    </>
  );
};
