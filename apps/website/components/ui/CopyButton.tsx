'use client';

import { IconCheck, IconCopy } from '@tabler/icons-react';
import { useEffect, useState } from 'react';

import { Button } from '@jarl-ui/react/button';
import { buttonTheme } from '@jarl-ui/theme';

import './CopyButton.css';

export interface CopyButtonProps {
  className?: string;
  /** Called on click, so it can read the DOM. */
  getText: () => string;
  /** The accessible name of the button. */
  label?: string;
}

export const CopyButton = ({ getText, className, label = 'Copy code' }: CopyButtonProps) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) {
      return;
    }

    const timeout = setTimeout(() => setCopied(false), 2000);

    return () => clearTimeout(timeout);
  }, [copied]);

  const copy = async () => {
    // rehype-pretty-code renders empty lines as a single space.
    await navigator.clipboard.writeText(getText().replace(/^ $/gm, '').trimEnd());
    setCopied(true);
  };

  return (
    <>
      <Button
        aria-label={label}
        className={['copy-button', className].filter(Boolean).join(' ')}
        onClick={copy}
        {...buttonTheme({ variant: 'ghost' })}
      >
        {copied ? <IconCheck aria-hidden size={16} /> : <IconCopy aria-hidden size={16} />}
      </Button>
      <output aria-live="polite" className="visually-hidden">
        {copied ? 'Copied to clipboard' : ''}
      </output>
    </>
  );
};
