import { IconMarkdown, IconPencil } from '@tabler/icons-react';

import { REPOSITORY_URL } from '@/constants';
import { getMarkdownUrl } from '@/lib/markdown-url';

import './PageSource.css';

export interface PageSourceProps {
  /** The path of the page's Markdown version, such as `/docs/components/button.md`. */
  markdown: string;
  /** The page's path under `content/docs`, such as `components/button`. Without it, nothing to edit. */
  path?: string;
}

export const PageSource = ({ markdown, path }: PageSourceProps) => (
  <p className="page-source" data-pagefind-ignore>
    {path && (
      <a href={`${REPOSITORY_URL}/edit/main/apps/website/content/docs/${path}/page.mdx`}>
        <IconPencil aria-hidden size={16} />
        Edit this page on GitHub
      </a>
    )}
    <a href={getMarkdownUrl(markdown)}>
      <IconMarkdown aria-hidden size={16} />
      View as Markdown
    </a>
  </p>
);
