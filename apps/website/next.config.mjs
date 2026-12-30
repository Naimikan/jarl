import createMdx from '@next/mdx';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import rehypePrettyCode from 'rehype-pretty-code';
import rehypeSlug from 'rehype-slug';
import remarkGfm from 'remark-gfm';

import rehypeCopyLabels from './bin/rehype-copy-labels.mjs';
import rehypeDemoLines from './bin/rehype-demo-lines.mjs';
import rehypePageActions from './bin/rehype-page-actions.mjs';
import rehypeTableLayout from './bin/rehype-table-layout.mjs';
import rehypeToc from './bin/rehype-toc.mjs';
import remarkCallouts from './bin/remark-callouts.mjs';
import remarkPageMeta from './bin/remark-page-meta.mjs';

const isProduction = process.env.NODE_ENV === 'production';

const withMdx = createMdx({
  options: {
    remarkPlugins: [remarkGfm, remarkCallouts, remarkPageMeta],
    rehypePlugins: [
      rehypeSlug,
      rehypeToc,
      rehypeTableLayout,
      rehypePageActions,
      [
        rehypeAutolinkHeadings,
        {
          test: ['h2', 'h3', 'h4', 'h5', 'h6'],
          behavior: 'append',
          // Hidden from assistive technology: inside the heading, its name would be read as part of
          // every heading. The table of contents links to the same sections.
          properties: {
            className: ['anchor'],
            ariaHidden: 'true',
            tabIndex: -1,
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
      // Both pass WCAG AA on the site's code background; github-light and github-dark do not.
      [
        rehypePrettyCode,
        { theme: { dark: 'github-dark-default', light: 'github-light-high-contrast' } },
      ],
      // After rehype-pretty-code, which replaces the properties of each <pre> and marks its lines.
      rehypeCopyLabels,
      rehypeDemoLines,
    ],
  },
});

export default withMdx({
  pageExtensions: ['ts', 'tsx', 'md', 'mdx'],
  reactStrictMode: true,
  // Where the export goes; the build itself is still in `.next`. Only tests/build-many-releases.mjs sets it.
  distDir: process.env.NEXT_DIST_DIR ?? '.next',
  output: 'export',
  basePath: isProduction ? '/jarl' : '',
  assetPrefix: isProduction ? '/jarl' : '',
  trailingSlash: true,
  images: { unoptimized: true },
});
