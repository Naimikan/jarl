'use client';

import { IconMarkdown } from '@tabler/icons-react';

import { buttonTheme } from '@jarl-ui/theme';

import { CopyButton } from '@/components/ui/CopyButton';
import { BASE_PATH, isProduction } from '@/constants';

import './PageActions.css';

export interface PageActionsProps {
  /** The path of the page's Markdown version, such as `/docs/components/button.md`. */
  markdown: string;
}

export const PageActions = ({ markdown }: PageActionsProps) => {
  // `next dev` serves it from the route that makes it: see app/markdown.
  const url = `${isProduction ? BASE_PATH : '/markdown'}${markdown}`;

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
      <CopyButton getText={getMarkdown} label="Copy as Markdown" showLabel />
      <a className="jarl-button" href={url} {...buttonTheme({ variant: 'ghost' })}>
        <IconMarkdown aria-hidden size={16} />
        View as Markdown
      </a>
    </div>
  );
};
