'use client';

import { IconArrowUpRight } from '@tabler/icons-react';

import { buttonTheme } from '@jarl-ui/theme';

import { CopyButton } from '@/components/ui/CopyButton';
import { getMarkdownUrl } from '@/lib/markdown-url';

import './PageActions.css';

export interface PageActionsProps {
  /** Pages of other sites about the same thing, such as the source of a component or a hook. */
  links?: { href: string; title: string }[];
  /** The path of the page's Markdown version, such as `/docs/components/button.md`. */
  markdown: string;
  /** What the component or the hook weighs: `4.4 kB`. */
  size?: string;
}

export const PageActions = ({ links = [], markdown, size }: PageActionsProps) => {
  const url = getMarkdownUrl(markdown);

  const getMarkdown = async () => {
    // A connection that hangs ends as a failed copy.
    const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });

    if (!response.ok) {
      throw new Error(`${url} answered ${response.status}`);
    }

    return response.text();
  };

  return (
    <div className="page-actions" data-pagefind-ignore>
      {links.map(({ href, title }) => (
        <a
          className="jarl-button"
          href={href}
          key={href}
          rel="noreferrer"
          target="_blank"
          {...buttonTheme({ variant: 'ghost' })}
        >
          {title}
          <IconArrowUpRight aria-hidden className="external-link__icon" size={14} />
          <span className="visually-hidden"> (opens in a new tab)</span>
        </a>
      ))}
      <CopyButton getText={getMarkdown} label="Copy as Markdown" showLabel />
      {size && (
        <span className="page-actions__size">
          <span className="visually-hidden">Size: </span>
          {size} with brotli
        </span>
      )}
    </div>
  );
};
