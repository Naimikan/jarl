'use client';

import { IconAlertCircle, IconCheck, IconCopy } from '@tabler/icons-react';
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

interface CopyResult {
  failed: boolean;
  id: number;
}

const COPIED = 'Copied to clipboard';
const FAILED = "Couldn't copy";

export const CopyButton = ({ getText, className, label = 'Copy code' }: CopyButtonProps) => {
  const [result, setResult] = useState<CopyResult | null>(null);

  useEffect(() => {
    if (!result) {
      return;
    }

    // A failure has a text to read.
    const timeout = setTimeout(() => setResult(null), result.failed ? 4000 : 2000);

    return () => clearTimeout(timeout);
  }, [result]);

  const showResult = (failed: boolean) =>
    setResult((previous) => ({ failed, id: (previous?.id ?? 0) + 1 }));

  const copy = async () => {
    // rehype-pretty-code renders empty lines as a single space.
    const text = getText().replace(/^ $/gm, '').trimEnd();

    try {
      // Without HTTPS there is no `navigator.clipboard`, which throws here too.
      await navigator.clipboard.writeText(text);
      showResult(false);
    } catch {
      showResult(true);
    }
  };

  const failed = result?.failed ?? false;

  return (
    <>
      <Button
        aria-label={failed ? `${FAILED}. ${label}` : label}
        className={['copy-button', className].filter(Boolean).join(' ')}
        onClick={copy}
        {...buttonTheme({ color: failed ? 'red' : undefined, variant: 'ghost' })}
      >
        {!result && <IconCopy aria-hidden size={16} />}
        {result && !failed && <IconCheck aria-hidden size={16} />}
        {failed && (
          <>
            <IconAlertCircle aria-hidden size={16} />
            <span className="copy-button__error">{FAILED}</span>
          </>
        )}
      </Button>
      <output aria-live="polite" className="visually-hidden">
        {/* The key replaces the element, so the same result twice in a row is announced twice. */}
        {result && <span key={result.id}>{failed ? FAILED : COPIED}</span>}
      </output>
    </>
  );
};
