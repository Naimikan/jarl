'use client';

import type { JarlComponent } from '@/utils/types/types';

import { TooltipContext } from '../contexts/Tooltip.context';
import { useTooltip } from '../hooks/useTooltip';
import type { TooltipProps } from '../types/Tooltip.types';

/**
 * The root of a tooltip. It renders no element: it holds the state that `TooltipTrigger` and
 * `TooltipContent` share. It takes the options of `useTooltip`.
 *
 * @example
 * <Tooltip>
 *   <TooltipTrigger>Archive</TooltipTrigger>
 *   <TooltipContent>You can restore it for 30 days</TooltipContent>
 * </Tooltip>
 *
 * @see https://naimikan.github.io/jarl/docs/components/tooltip
 */
export const Tooltip: JarlComponent<TooltipProps> = ({ children, ...options }) => {
  const tooltip = useTooltip(options);

  return <TooltipContext value={tooltip}>{children}</TooltipContext>;
};

Tooltip.displayName = 'Jarl.Tooltip';
