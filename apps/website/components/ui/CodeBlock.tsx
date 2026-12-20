'use client';

import { type ComponentPropsWithoutRef, useRef } from 'react';

import { CopyButton } from './CopyButton';

import './CodeBlock.css';

type CodeBlockProps = ComponentPropsWithoutRef<'pre'> & { 'data-language'?: string };

/** Replaces the `<pre>` that rehype-pretty-code renders, to add a bar with the language and a copy button. */
export const CodeBlock = (props: CodeBlockProps) => {
  const preRef = useRef<HTMLPreElement>(null);
  const language = props['data-language'];

  return (
    <div className="code-block">
      <div className="code-block__bar">
        {language && <span className="code-block__language">{language}</span>}
        <CopyButton
          className="code-block__copy"
          getText={() => preRef.current?.textContent ?? ''}
        />
      </div>
      <pre ref={preRef} {...props} />
    </div>
  );
};
