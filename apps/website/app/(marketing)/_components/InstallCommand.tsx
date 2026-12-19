'use client';

import { CopyButton } from '@/components/ui/CopyButton';

const COMMAND = 'pnpm add @jarl/react @jarl/theme';

export const InstallCommand = () => (
  <div className="install-command">
    <code>
      <span aria-hidden className="install-command__prompt">
        ${' '}
      </span>
      {COMMAND}
    </code>
    <CopyButton getText={() => COMMAND} />
  </div>
);
