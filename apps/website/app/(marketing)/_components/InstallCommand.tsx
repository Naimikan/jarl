'use client';

import { Fragment } from 'react';

import { CopyButton } from '@/components/ui/CopyButton';

const WORDS = ['pnpm add', '@jarl-ui/react', '@jarl-ui/theme'];

export const InstallCommand = () => (
  <div className="install-command">
    <code className="install-command__code">
      <span aria-hidden className="install-command__prompt">
        ${' '}
      </span>
      {WORDS.map((word, index) => (
        <Fragment key={word}>
          {index > 0 && ' '}
          <span className="install-command__word">{word}</span>
        </Fragment>
      ))}
    </code>
    <CopyButton getText={() => WORDS.join(' ')} label="Copy install command" />
  </div>
);
