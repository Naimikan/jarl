'use client';

import { useId } from 'react';

import { Button } from '@jarl-ui/react/button';
import { useFloating } from '@jarl-ui/react/floating';

export const BasicExample = () => {
  const id = useId();
  const titleId = useId();
  const { open, setOpen, getFloatingProps, getTriggerProps } = useFloating({
    closeOnFocusOut: true,
    id,
    initialFocus: 'first',
  });

  return (
    <>
      <Button
        {...getTriggerProps({ onClick: () => setOpen(!open) })}
        aria-controls={id}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        Notifications
      </Button>
      <div
        aria-labelledby={titleId}
        className="floating-panel"
        role="dialog"
        {...getFloatingProps()}
      >
        <h3 className="floating-panel__title" id={titleId}>
          Notifications
        </h3>
        <p>You have 3 unread notifications.</p>
        <Button onClick={() => setOpen(false)}>Mark all as read</Button>
      </div>
    </>
  );
};
