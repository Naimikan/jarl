'use client';

import { type KeyboardEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react';

import { Button } from '@jarl-ui/react/button';
import { buttonTheme } from '@jarl-ui/theme';

import { type LiveHtml, type LivePart, readLiveHtml } from '@/lib/live-html';
import { getTabFromKey } from '@/lib/tabs';

import { CopyButton } from './CopyButton';
import { Fold } from './Fold';
import { LiveHtmlCaption, LiveHtmlCode } from './LiveHtml';
import { StyleSwitch } from './StyleSwitch';

import './Example.css';
import './Unstyled.css';
import './Demo.css';

export interface DemoProps {
  /** The fenced code block shown in the React tab. */
  children: ReactNode;
  /** The name of the copy button. `bin/rehype-copy-labels.mjs` passes it, from the title of the page. */
  copyLabel?: string;
  /** How many lines the code has. `bin/rehype-demo-lines.mjs` passes it. */
  lines?: string;
  /** What to follow in the HTML. The elements with something `live`, or a `state`, show under the demo. */
  live?: LivePart[];
  /** What the code renders. */
  preview: ReactNode;
  /** What to say on a touch screen, in place of the HTML, when the component does nothing there. */
  touchNote?: string;
}

const TABS = ['react', 'html'] as const;
type Tab = (typeof TABS)[number];

const TAB_LABELS: Record<Tab, string> = { react: 'React', html: 'HTML it renders' };

const STYLES = [
  { label: 'No CSS', value: 'none' },
  { label: 'Theme', value: 'theme' },
] as const;
type Styles = (typeof STYLES)[number]['value'];

const NO_PARTS: LivePart[] = [];
const EMPTY: LiveHtml = { lines: [], parts: [] };

/** The component at the top of its page, with the theme or without it, its code and the HTML it renders now. */
export const Demo = ({
  children,
  copyLabel,
  lines = '0',
  live = NO_PARTS,
  preview,
  touchNote,
}: DemoProps) => {
  const [selected, setSelected] = useState<Tab>('react');
  const [styles, setStyles] = useState<Styles>('theme');
  /** The one with the theme: without it, the demo is smaller and the page would move. */
  const [height, setHeight] = useState<number>();
  const [html, setHtml] = useState(EMPTY);
  const id = useId();
  const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});
  const codeRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const captioned = live.filter((part) => part.live || part.state);

  useEffect(() => {
    const root = previewRef.current;

    if (!root) {
      return;
    }

    const update = () => setHtml(readLiveHtml(root, live));
    const observer = new MutationObserver(update);

    observer.observe(root, {
      attributes: true,
      characterData: true,
      childList: true,
      subtree: true,
    });
    // `:checked` changes no attribute.
    root.addEventListener('change', update);
    update();

    return () => {
      observer.disconnect();
      root.removeEventListener('change', update);
    };
  }, [live]);

  const handleStyles = (value: Styles) => {
    if (styles === 'theme') {
      setHeight(stageRef.current?.offsetHeight);
    }

    setStyles(value);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const target = getTabFromKey(TABS, selected, event.key);

    if (target) {
      event.preventDefault();
      setSelected(target);
      tabRefs.current[target]?.focus();
    }
  };

  return (
    <section aria-label="Demo" className="example demo">
      <div
        className="demo__stage"
        data-pagefind-ignore
        data-touch-note={touchNote ? true : undefined}
        ref={stageRef}
        style={styles === 'theme' ? undefined : { minBlockSize: height }}
      >
        <StyleSwitch
          className="demo__styles"
          label="Styles of the demo"
          onChange={handleStyles}
          options={STYLES}
          value={styles}
        />
        <div
          className="example__preview demo__preview"
          data-unstyled={styles === 'theme' ? undefined : 'all'}
          ref={previewRef}
        >
          {preview}
        </div>
        {captioned.length > 0 && <LiveHtmlCaption live={captioned} parts={html.parts} />}
        {touchNote && <p className="demo__touch-note">{touchNote}</p>}
      </div>

      <div className="example__toolbar demo__toolbar" data-pagefind-ignore>
        <div aria-label="Code of the demo" className="example__tabs" role="tablist">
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
              {TAB_LABELS[tab]}
            </Button>
          ))}
        </div>
        {selected === 'react' && (
          <CopyButton
            getText={() => codeRef.current?.querySelector('pre')?.textContent ?? ''}
            label={copyLabel}
          />
        )}
      </div>

      <div
        aria-labelledby={`${id}-react-tab`}
        className="example__code"
        hidden={selected !== 'react'}
        id={`${id}-react-panel`}
        ref={codeRef}
        role="tabpanel"
      >
        <Fold limit={6} lines={Number(lines)}>
          {children}
        </Fold>
      </div>
      <div
        aria-labelledby={`${id}-html-tab`}
        className="demo__html"
        data-pagefind-ignore
        hidden={selected !== 'html'}
        id={`${id}-html-panel`}
        role="tabpanel"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the APG asks for it when a panel has nothing to focus at its start.
        tabIndex={0}
      >
        <Fold limit={12} lines={html.lines.length}>
          <LiveHtmlCode lines={html.lines} />
        </Fold>
      </div>
    </section>
  );
};
