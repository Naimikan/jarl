import { notFound } from 'next/navigation';
import type { MDXProps } from 'mdx/types';
import type { ComponentType } from 'react';

import type { Heading } from '@/components/layout/TableOfContents';

/** Exported by every MDX page through `bin/remark-page-meta.mjs`. */
export interface PageMeta {
  description?: string;
  title?: string;
}

export async function getDocBySlug(slug: string) {
  try {
    const mod = await import(`@/content/docs/${slug}/page.mdx`);

    return {
      Content: mod.default as ComponentType<MDXProps>,
      // From `bin/rehype-toc.mjs`.
      toc: (mod.toc ?? []) as Heading[],
      meta: (mod.meta ?? {}) as PageMeta,
    };
  } catch {
    notFound();
  }
}
