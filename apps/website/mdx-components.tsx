import Link from 'next/link';
import type { MDXComponents } from 'mdx/types';
import type { ComponentPropsWithoutRef } from 'react';

import { CodeBlock } from '@/components/ui/CodeBlock';
import { Example } from '@/components/ui/Example';
import { Prose } from '@/components/ui/Prose';

// biome-ignore lint/style/useNamingConvention: the name @next/mdx looks for.
export const useMDXComponents = (components: MDXComponents): MDXComponents => {
  return {
    wrapper: Prose,
    // Internal links go through next/link so they get the basePath and client navigation.
    a: ({ href = '', ...props }: ComponentPropsWithoutRef<'a'>) =>
      href.startsWith('/') ? <Link href={href} {...props} /> : <a href={href} {...props} />,
    pre: CodeBlock,
    // Explicit roles: Safari drops table semantics when CSS changes `display`, as API tables do on phones.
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
    // `data-empty` marks a "-" (no value), which the stacked API table on phones leaves out.
    td: (props: ComponentPropsWithoutRef<'td'>) => (
      <td data-empty={props.children === '-' || undefined} role="cell" {...props} />
    ),
    /* biome-ignore-end lint/a11y/noRedundantRoles: see above. */
    Example,
    ...components,
  };
};
