'use client';

import { Tooltip, TooltipContent, TooltipTrigger } from '@jarl-ui/react/tooltip';

import { Button } from '@/components/wrappers/Button';

export const DisabledExample = () => (
  <Tooltip>
    <TooltipTrigger
      render={
        <Button disabled focusable>
          Publish
        </Button>
      }
    />
    <TooltipContent>It is already published</TooltipContent>
  </Tooltip>
);
