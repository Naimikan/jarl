'use client';

import { IconChevronDown } from '@tabler/icons-react';
import { type CSSProperties, type ReactNode, useId, useRef, useState } from 'react';

import { Button } from '@jarl-ui/react/button';
import { buttonTheme } from '@jarl-ui/theme';

import './Fold.css';

export interface FoldProps {
  /** A `<pre>`. */
  children: ReactNode;
  /** How many lines show while it is folded. */
  limit: number;
  /** How many lines the code has. */
  lines: number;
}

/** Hiding fewer lines than these is not worth a button. */
const WORTH_FOLDING = 3;

/** Shows the first lines of a long block of code, and a button for the rest. */
export const Fold = ({ children, limit, lines }: FoldProps) => {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const id = useId();
  const isLong = lines > limit + WORTH_FOLDING;

  const toggle = () => {
    setOpen(!open);

    if (open) {
      // Folded, the button is where the code was, maybe over the window.
      requestAnimationFrame(() => buttonRef.current?.scrollIntoView({ block: 'nearest' }));
    }
  };

  return (
    <>
      <div
        className="fold"
        data-folded={(isLong && !open) || undefined}
        id={id}
        style={{ '--fold-lines': limit } as CSSProperties}
      >
        {children}
      </div>
      {isLong && (
        <div className="fold__bar" data-pagefind-ignore>
          <Button
            aria-controls={id}
            aria-expanded={open}
            onClick={toggle}
            ref={buttonRef}
            {...buttonTheme({ variant: 'ghost' })}
          >
            {open ? 'Show less' : 'Show all the code'}
            <IconChevronDown aria-hidden className="fold__icon" size={16} />
          </Button>
        </div>
      )}
    </>
  );
};
