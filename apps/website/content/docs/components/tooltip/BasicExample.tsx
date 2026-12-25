'use client';

import { Tooltip, TooltipContent, TooltipTrigger } from '@jarl/react/tooltip';

import { Button } from '@/components/wrappers/Button';

export const BasicExample = () => (
  <Tooltip>
    <TooltipTrigger render={<Button />}>Archive</TooltipTrigger>
    <TooltipContent>You can restore it for 30 days</TooltipContent>
  </Tooltip>
);
