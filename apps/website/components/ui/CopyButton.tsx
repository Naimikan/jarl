'use client';

import { IconAlertCircle, IconCheck, IconCopy } from '@tabler/icons-react';
import { useEffect, useRef, useState } from 'react';

import { Button } from '@jarl-ui/react/button';
import { buttonTheme } from '@jarl-ui/theme';

import './CopyButton.css';

export interface CopyButtonProps {
  className?: string;
  /** Called on click, so it can read the DOM or fetch the text. */
  getText: () => string | Promise<string>;
  /** The accessible name of the button. */
  label?: string;
  /** Shows the label next to the icon, and what happened in its place. */
  showLabel?: boolean;
}

interface CopyResult {
  failed: boolean;
  id: number;
}

const COPIED = 'Copied to clipboard';
const FAILED = "Couldn't copy";

// rehype-pretty-code renders empty lines as a single space.
const clean = (text: string) => text.replace(/^ $/gm, '').trimEnd();

/** Safari only lets a page copy during the click, so a text still to come is passed as a promise. */
const write = (text: string | Promise<string>) => {
  if (typeof text === 'string') {
    return navigator.clipboard.writeText(clean(text));
  }

  const blob = text.then((value) => new Blob([clean(value)], { type: 'text/plain' }));
  // Nobody waits for it when the clipboard fails first.
  blob.catch(() => undefined);

  return navigator.clipboard.write([new ClipboardItem({ 'text/plain': blob })]);
};

export const CopyButton = ({
  getText,
  className,
  label = 'Copy code',
  showLabel = false,
}: CopyButtonProps) => {
  const [result, setResult] = useState<CopyResult | null>(null);
  const lastCopy = useRef(0);

  useEffect(() => {
    if (!result) {
      return;
    }

    // A failure has a text to read.
    const timeout = setTimeout(() => setResult(null), result.failed ? 4000 : 2000);

    return () => clearTimeout(timeout);
  }, [result]);

  const copy = async () => {
    lastCopy.current += 1;
    const id = lastCopy.current;

    // Firefox and Safari reject a copy when another one starts: only the last one counts.
    const showResult = (failed: boolean) => {
      if (id === lastCopy.current) {
        setResult({ failed, id });
      }
    };

    try {
      // Without HTTPS there is no `navigator.clipboard`, which throws here too.
      await write(getText());
      showResult(false);
    } catch {
      showResult(true);
    }
  };

  const failed = result?.failed ?? false;
  const message = failed ? FAILED : 'Copied';
  const showsMessage = result !== null && (failed || showLabel);

  return (
    <>
      <Button
        aria-label={showsMessage ? `${message}. ${label}` : label}
        className={['copy-button', className].filter(Boolean).join(' ')}
        onClick={copy}
        {...buttonTheme({ color: failed ? 'red' : undefined, variant: 'ghost' })}
      >
        {!result && <IconCopy aria-hidden size={16} />}
        {result && !failed && <IconCheck aria-hidden size={16} />}
        {failed && <IconAlertCircle aria-hidden size={16} />}
        {showLabel ? (
          // Both texts take the same place, so what is next to the button does not move.
          <span className="copy-button__label">
            <span data-hidden={showsMessage || undefined}>{label}</span>
            {showsMessage && <span>{message}</span>}
          </span>
        ) : (
          failed && <span className="copy-button__error">{FAILED}</span>
        )}
      </Button>
      <output aria-live="polite" className="visually-hidden">
        {/* The key replaces the element, so the same result twice in a row is announced twice. */}
        {result && <span key={result.id}>{failed ? FAILED : COPIED}</span>}
      </output>
    </>
  );
};
