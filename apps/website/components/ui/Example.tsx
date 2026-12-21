'use client';

import { type KeyboardEvent, type ReactNode, useId, useRef, useState } from 'react';

import { Button } from '@jarl/react/button';
import { buttonTheme } from '@jarl/theme';

import { getTabFromKey } from '@/lib/tabs';

import { CopyButton } from './CopyButton';

import './Example.css';

export interface ExampleProps {
  /** The fenced code block shown in the Code tab. */
  children: ReactNode;
  /** What the code renders, shown in the Preview tab. */
  preview: ReactNode;
}

const TABS = ['preview', 'code'] as const;
type Tab = (typeof TABS)[number];

const LABELS: Record<Tab, string> = { preview: 'Preview', code: 'Code' };

/** Both panels stay mounted, so the state of the preview survives a tab switch. */
export const Example = ({ children, preview }: ExampleProps) => {
  const [selected, setSelected] = useState<Tab>('preview');
  const id = useId();
  const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});
  const codeRef = useRef<HTMLDivElement>(null);

  const select = (tab: Tab) => {
    setSelected(tab);
    tabRefs.current[tab]?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const target = getTabFromKey(TABS, selected, event.key);

    if (target) {
      event.preventDefault();
      select(target);
    }
  };

  return (
    <div className="example">
      <div className="example__toolbar">
        <div aria-label="Example" className="example__tabs" role="tablist">
          {TABS.map((tab) => (
            <Button
              aria-controls={`${id}-${tab}-panel`}
              aria-selected={selected === tab}
              className="example__tab"
              id={`${id}-${tab}-tab`}
              key={tab}
              onClick={() => setSelected(tab)}
              onKeyDown={handleKeyDown}
              ref={(element) => {
                tabRefs.current[tab] = element;
              }}
              role="tab"
              tabIndex={selected === tab ? 0 : -1}
              {...buttonTheme({ variant: 'ghost' })}
            >
              {LABELS[tab]}
            </Button>
          ))}
        </div>
        <CopyButton getText={() => codeRef.current?.querySelector('pre')?.textContent ?? ''} />
      </div>

      <div
        aria-labelledby={`${id}-preview-tab`}
        className="example__preview"
        hidden={selected !== 'preview'}
        id={`${id}-preview-panel`}
        role="tabpanel"
      >
        {preview}
      </div>
      <div
        aria-labelledby={`${id}-code-tab`}
        className="example__code"
        hidden={selected !== 'code'}
        id={`${id}-code-panel`}
        ref={codeRef}
        role="tabpanel"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: WAI-ARIA Tabs: a panel without focusable content (here, scrollable code) takes tabIndex 0.
        tabIndex={0}
      >
        {children}
      </div>
    </div>
  );
};
