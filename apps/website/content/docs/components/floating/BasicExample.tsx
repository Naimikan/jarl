'use client';

import { Button } from '@jarl/react/button';
import { useFloating } from '@jarl/react/floating';

export const BasicExample = () => {
  const { open, setOpen, floatingProps, triggerProps } = useFloating({ initialFocus: 'first' });
  const titleId = `${floatingProps.id}-title`;

  return (
    <>
      <Button
        {...triggerProps}
        aria-controls={floatingProps.id}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen(!open)}
      >
        Notifications
      </Button>
      <div aria-labelledby={titleId} className="floating-panel" role="dialog" {...floatingProps}>
        <h3 className="floating-panel__title" id={titleId}>
          Notifications
        </h3>
        <p>You have 3 unread notifications.</p>
        <Button onClick={() => setOpen(false)}>Mark all as read</Button>
      </div>
    </>
  );
};
