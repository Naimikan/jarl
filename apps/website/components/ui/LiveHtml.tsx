'use client';

import { type CSSProperties, type ReactNode, useEffect, useRef } from 'react';

import type { HtmlAttribute, HtmlLine, HtmlPart, HtmlToken, LivePart } from '@/lib/live-html';

import './LiveHtml.css';

const Attribute = ({ name, value }: Pick<HtmlAttribute, 'name' | 'value'>) => (
  <>
    <span className="live-html__name">{name}</span>
    {value !== '' && (
      <>
        =<span className="live-html__value">&quot;{value}&quot;</span>
      </>
    )}
  </>
);

interface MarkProps {
  children: ReactNode;
  /** Whether it is lit when it enters the page, and not only when its value changes. */
  lightsOnMount?: boolean;
  /** Nothing shows while it is `null`. */
  value: string | null;
}

/** Marks what changes, and lights it for a moment when it does. */
const Mark = ({ children, lightsOnMount = false, value }: MarkProps) => {
  const ref = useRef<HTMLElement>(null);
  const previous = useRef(lightsOnMount ? null : value);

  useEffect(() => {
    if (previous.current === value) {
      return;
    }

    previous.current = value;

    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      ref.current?.animate([{ backgroundColor: 'var(--live-html-flash)' }, {}], {
        duration: 1400,
        easing: 'ease-in',
      });
    }
  }, [value]);

  return (
    value !== null && (
      <mark className="live-html__mark" ref={ref}>
        {children}
      </mark>
    )
  );
};

const Token = ({ token }: { token: HtmlToken }) => {
  if (token.kind !== 'attribute') {
    return token.kind === 'tag' ? <span className="live-html__tag">{token.text}</span> : token.text;
  }

  const { live, name, value } = token.attribute;

  return live ? (
    // The first ones enter with their tab closed.
    <Mark lightsOnMount value={value}>
      <Attribute name={name} value={value} />
    </Mark>
  ) : (
    <span className="live-html__pair">
      <Attribute name={name} value={value} />
    </span>
  );
};

/** The whole HTML of a demo, with what changes marked. */
export const LiveHtmlCode = ({ lines }: { lines: HtmlLine[] }) => (
  <pre className="live-html">
    <code>
      {lines.map(({ depth, tokens }, line) => (
        <span className="live-html__line" key={line} style={{ '--depth': depth } as CSSProperties}>
          {tokens.map((token, index) => (
            <Token
              key={token.kind === 'attribute' ? token.attribute.name : `${index}-${token.kind}`}
              token={token}
            />
          ))}
        </span>
      ))}
    </code>
  </pre>
);

const Part = ({ keep, live, state, tag }: HtmlPart) => {
  if (state) {
    return (
      <>
        {keep.map(({ name, value }) => `[${name}="${value}"]`)}
        <Mark value={state}>{state}</Mark>
      </>
    );
  }

  const isPlain = live.every(({ value }) => value === null);

  return (
    <>
      <span>
        &lt;{tag}
        {keep.map(({ name, value }) => (
          <span key={name}>
            {' '}
            <Attribute name={name} value={value} />
          </span>
        ))}
        {isPlain && '>'}
      </span>
      {/* Always here, so an attribute that appears is lit too. */}
      <span className="live-caption__attributes">
        {live.map(({ name, value }) => (
          <span key={name}>
            {value !== null && ' '}
            <Mark value={value}>
              <Attribute name={name} value={value ?? ''} />
            </Mark>
          </span>
        ))}
        {!isPlain && '>'}
      </span>
    </>
  );
};

export interface LiveHtmlCaptionProps {
  /** What the page follows: its place is kept until the browser can read it. */
  live: LivePart[];
  /** Empty before that. */
  parts: HtmlPart[];
}

/** Only the elements that change, and in them only what tells them apart and what changes. */
export const LiveHtmlCaption = ({ live, parts }: LiveHtmlCaptionProps) => (
  <div className="live-caption" data-pagefind-ignore>
    <p className="visually-hidden">
      {live.some(({ state }) => state)
        ? 'CSS selector that matches as you use the demo:'
        : 'HTML that changes as you use the demo:'}
    </p>
    <code className="live-caption__code">
      {live.map(({ select, state }) => {
        const part = parts.find((candidate) => candidate.select === select);

        return (
          <span className="live-caption__part" data-kind={state ? 'selector' : 'html'} key={select}>
            {part && <Part {...part} />}
          </span>
        );
      })}
    </code>
  </div>
);
