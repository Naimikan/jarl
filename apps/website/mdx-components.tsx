import { IconArrowUpRight } from '@tabler/icons-react';
import Link from 'next/link';
import type { MDXComponents } from 'mdx/types';
import type { ComponentPropsWithoutRef } from 'react';

import { ApiTable } from '@/components/ui/ApiTable';
import { Callout } from '@/components/ui/Callout';
import { CodeBlock } from '@/components/ui/CodeBlock';
import { ComponentCards } from '@/components/ui/ComponentCards';
import { Demo } from '@/components/ui/Demo';
import { Example } from '@/components/ui/Example';
import { Guideline, Guidelines } from '@/components/ui/Guideline';
import { PackageSizes } from '@/components/ui/PackageSizes';
import { Prose } from '@/components/ui/Prose';
import { Unreleased } from '@/components/ui/Unreleased';

// biome-ignore lint/style/useNamingConvention: the name @next/mdx looks for.
export const useMDXComponents = (components: MDXComponents): MDXComponents => {
  return {
    wrapper: Prose,
    // Internal links go through next/link so they get the basePath and client navigation. Links to
    // other sites, and to files of this one such as `llms.txt`, open in a new tab: the arrow, and a text for screen readers, say so before following them.
    a: ({ children, href = '', ...props }: ComponentPropsWithoutRef<'a'>) => {
      if (href.startsWith('/')) {
        return (
          <Link href={href} {...props}>
            {children}
          </Link>
        );
      }

      // A file that the browser downloads opens no tab.
      if (/^https?:\/\//.test(href) && !href.endsWith('.tgz')) {
        return (
          <a className="external-link" href={href} rel="noreferrer" target="_blank" {...props}>
            {children}
            <IconArrowUpRight aria-hidden className="external-link__icon" size={14} />
            <span className="visually-hidden" data-pagefind-ignore>
              {' '}
              (opens in a new tab)
            </span>
          </a>
        );
      }

      return (
        <a href={href} {...props}>
          {children}
        </a>
      );
    },
    // Markdown only produces a <div> for callouts; JSX written in MDX does not go through here.
    div: ({ className, ...props }: ComponentPropsWithoutRef<'div'>) =>
      className === 'callout' ? (
        <Callout className={className} {...props} />
      ) : (
        <div className={className} {...props} />
      ),
    pre: CodeBlock,
    // Explicit roles: Safari drops table semantics when CSS changes `display`, as tables do on phones.
    /* biome-ignore-start lint/a11y/noRedundantRoles: see above. */
    table: (props: ComponentPropsWithoutRef<'table'>) => (
      <div className="table-scroll">
        <table role="table" {...props} />
      </div>
    ),
    thead: (props: ComponentPropsWithoutRef<'thead'>) => <thead role="rowgroup" {...props} />,
    tbody: (props: ComponentPropsWithoutRef<'tbody'>) => <tbody role="rowgroup" {...props} />,
    tr: (props: ComponentPropsWithoutRef<'tr'>) => <tr role="row" {...props} />,
    // biome-ignore lint/a11y/useSemanticElements: it is a <th>; the role is explicit for the same reason.
    th: (props: ComponentPropsWithoutRef<'th'>) => <th role="columnheader" {...props} />,
    td: (props: ComponentPropsWithoutRef<'td'>) => <td role="cell" {...props} />,
    /* biome-ignore-end lint/a11y/noRedundantRoles: see above. */
    ApiTable,
    ComponentCards,
    Demo,
    Example,
    Guideline,
    Guidelines,
    PackageSizes,
    Unreleased,
    ...components,
  };
};
