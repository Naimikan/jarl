'use client';

import { useState } from 'react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@jarl-ui/react/tooltip';

import { Button } from '@/components/wrappers/Button';

export const CopyExample = () => {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  return (
    <>
      <Tooltip
        onOpenChange={(next, { reason }) => {
          setOpen(next);

          if (reason !== 'trigger-press') {
            setCopied(false);
          }
        }}
        open={open || copied}
      >
        <TooltipTrigger onClick={() => setCopied(true)} render={<Button />}>
          Copy link
        </TooltipTrigger>
        <TooltipContent>{copied ? 'Link copied' : 'Anyone with it can read'}</TooltipContent>
      </Tooltip>
      <span className="visually-hidden" role="status">
        {copied ? 'Link copied' : ''}
      </span>
    </>
  );
};
