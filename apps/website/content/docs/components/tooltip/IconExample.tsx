'use client';

import { IconArchive } from '@tabler/icons-react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@jarl-ui/react/tooltip';

import { Button } from '@/components/wrappers/Button';

export const IconExample = () => (
  <Tooltip>
    <TooltipTrigger
      render={
        <Button aria-label="Archive">
          <IconArchive aria-hidden size={18} />
        </Button>
      }
    />
    <TooltipContent>Archive</TooltipContent>
  </Tooltip>
);
