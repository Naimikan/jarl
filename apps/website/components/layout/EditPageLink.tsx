import { IconPencil } from '@tabler/icons-react';

import { REPOSITORY_URL } from '@/constants';

import './EditPageLink.css';

export interface EditPageLinkProps {
  /** The page's path under `content/docs`, such as `components/button`. */
  path: string;
}

export const EditPageLink = ({ path }: EditPageLinkProps) => (
  <p className="edit-page" data-pagefind-ignore>
    <a href={`${REPOSITORY_URL}/edit/main/apps/website/content/docs/${path}/page.mdx`}>
      <IconPencil aria-hidden size={16} />
      Edit this page on GitHub
    </a>
  </p>
);
