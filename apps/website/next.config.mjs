import createMdx from '@next/mdx';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import rehypePrettyCode from 'rehype-pretty-code';
import rehypeSlug from 'rehype-slug';
import remarkGfm from 'remark-gfm';
import { remarkMdxToc } from 'remark-mdx-toc';

import rehypeTableLayout from './bin/rehype-table-layout.mjs';
import remarkPageMeta from './bin/remark-page-meta.mjs';

const isProduction = process.env.NODE_ENV === 'production';

const withMdx = createMdx({
  options: {
    remarkPlugins: [remarkGfm, remarkMdxToc, remarkPageMeta],
    rehypePlugins: [
      rehypeSlug,
      rehypeTableLayout,
      [
        rehypeAutolinkHeadings,
        {
          test: ['h2', 'h3', 'h4', 'h5', 'h6'],
          behavior: 'append',
          properties: {
            className: ['anchor'],
            ariaLabel: 'Link to section',
          },
          content: {
            type: 'element',
            tagName: 'span',
            // Out of the search index: results would show "#" after each heading.
            properties: { dataPagefindIgnore: '' },
            children: [{ type: 'text', value: '#' }],
          },
        },
      ],
      [rehypePrettyCode, { theme: { dark: 'github-dark', light: 'github-light' } }],
    ],
  },
});

export default withMdx({
  pageExtensions: ['ts', 'tsx', 'md', 'mdx'],
  reactStrictMode: true,
  output: 'export',
  basePath: isProduction ? '/jarl' : '',
  assetPrefix: isProduction ? '/jarl' : '',
  trailingSlash: true,
  images: { unoptimized: true },
});
