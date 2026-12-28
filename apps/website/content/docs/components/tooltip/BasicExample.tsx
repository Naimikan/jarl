'use client';

import { Tooltip, TooltipContent, TooltipTrigger } from '@jarl-ui/react/tooltip';

import { Button } from '@/components/wrappers/Button';

export const BasicExample = () => (
  <Tooltip>
    <TooltipTrigger render={<Button>Archive</Button>} />
    <TooltipContent>You can restore it for 30 days</TooltipContent>
  </Tooltip>
);
