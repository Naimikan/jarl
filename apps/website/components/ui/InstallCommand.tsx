'use client';

import { Fragment } from 'react';

import { CopyButton } from './CopyButton';

import './InstallCommand.css';

const PACKAGES = ['@jarl-ui/react', '@jarl-ui/theme'];

export interface InstallCommandProps {
  /** Without it, the command installs the latest version. */
  version?: string;
}

export const InstallCommand = ({ version }: InstallCommandProps) => {
  const words = ['pnpm add', ...PACKAGES.map((name) => (version ? `${name}@${version}` : name))];

  return (
    <div className="install-command">
      <code className="install-command__code">
        <span aria-hidden className="install-command__prompt">
          ${' '}
        </span>
        {words.map((word, index) => (
          <Fragment key={word}>
            {index > 0 && ' '}
            <span className="install-command__word">{word}</span>
          </Fragment>
        ))}
      </code>
      <CopyButton getText={() => words.join(' ')} label="Copy install command" />
    </div>
  );
};
