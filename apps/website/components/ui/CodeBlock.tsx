'use client';

import { type ComponentPropsWithoutRef, useRef } from 'react';

import { CopyButton } from './CopyButton';

import './CodeBlock.css';

/** Replaces the `<pre>` that rehype-pretty-code renders, to add a copy button. */
export const CodeBlock = (props: ComponentPropsWithoutRef<'pre'>) => {
  const preRef = useRef<HTMLPreElement>(null);

  return (
    <div className="code-block">
      <pre ref={preRef} {...props} />
      <CopyButton className="code-block__copy" getText={() => preRef.current?.textContent ?? ''} />
    </div>
  );
};
