import type { MDXComponents } from 'mdx/types';
import Link from 'next/link';
import type { ComponentPropsWithoutRef } from 'react';

import { CodeBlock } from '@/components/ui/CodeBlock';
import { Example } from '@/components/ui/Example';
import { Prose } from '@/components/ui/Prose';

// import { LiveEditor } from './_components/live-editor/dynamic';

export const useMDXComponents = (components: MDXComponents): MDXComponents => {
  return {
    wrapper: Prose,
    // Internal links go through next/link so they get the basePath and client navigation.
    a: ({ href = '', ...props }: ComponentPropsWithoutRef<'a'>) =>
      href.startsWith('/') ? <Link href={href} {...props} /> : <a href={href} {...props} />,
    pre: CodeBlock,
    table: (props: ComponentPropsWithoutRef<'table'>) => (
      <div className="table-scroll">
        <table {...props} />
      </div>
    ),
    // biome-ignore lint/style/useNamingConvention: MDX components are PascalCase
    Example,
    ...components,
    // customLiveCode: LiveEditor,
  };
};
