'use client';

import { withClassName } from '@/utils/css/withClassName';
import type { JarlComponent } from '@/utils/types/types';

import { useTooltipContext } from '../hooks/useTooltipContext';
import type { TooltipContentProps } from '../types/Tooltip.types';

/**
 * The message: a `<span>` with the `jarl-tooltip` class, shown in the browser's top layer while the
 * tooltip is open. Text only: a link or a button inside cannot be reached.
 *
 * @example
 * <TooltipContent {...tooltipTheme({ arrow: true })}>Archive</TooltipContent>
 */
export const TooltipContent: JarlComponent<TooltipContentProps> = ({
  className,
  ref,
  ...props
}) => {
  const { getTooltipProps } = useTooltipContext('TooltipContent');

  // A `<span>`, so a tooltip can go inside a paragraph.
  return (
    <span
      {...getTooltipProps({ ...props, ref })}
      className={withClassName('jarl-tooltip', className)}
    />
  );
};

TooltipContent.displayName = 'Jarl.TooltipContent';
