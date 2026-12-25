'use client';

import { Tooltip, TooltipContent, TooltipTrigger } from '@jarl/react/tooltip';
import { tooltipTheme } from '@jarl/theme';
import type { AnchoredPlacement } from '@jarl/react/floating';

import { Button } from '@/components/wrappers/Button';

const placements: AnchoredPlacement[] = ['top', 'right', 'bottom-start', 'left'];

export const ArrowExample = () => (
  <div className="tooltip-example__row">
    {placements.map((placement) => (
      <Tooltip key={placement} placement={placement}>
        <TooltipTrigger render={<Button />}>{placement}</TooltipTrigger>
        <TooltipContent {...tooltipTheme({ arrow: true })}>Points at its button</TooltipContent>
      </Tooltip>
    ))}
  </div>
);
