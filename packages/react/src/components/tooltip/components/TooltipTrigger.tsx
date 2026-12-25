'use client';

import { useRender } from '@/hooks/useRender';
import type { JarlComponent } from '@/utils/types/types';

import { useTooltipContext } from '../hooks/useTooltipContext';
import type { TooltipTriggerProps, TooltipTriggerRenderProps } from '../types/Tooltip.types';

/**
 * The element the tooltip is about. It renders a `<button>`, or the element in `render`, which keeps its
 * own name: an icon-only button still needs its `aria-label`.
 *
 * @example
 * <TooltipTrigger render={<Button aria-label="Archive" />}>
 *   <ArchiveIcon aria-hidden />
 * </TooltipTrigger>
 */
export const TooltipTrigger: JarlComponent<TooltipTriggerProps> = ({ ref, render, ...props }) => {
  const { getTriggerProps } = useTooltipContext('TooltipTrigger');

  return useRender<TooltipTriggerRenderProps>(
    render,
    getTriggerProps({ ...props, ref }) as TooltipTriggerRenderProps,
    (rendered) => <button {...rendered} type={props.type ?? 'button'} />,
  );
};

TooltipTrigger.displayName = 'Jarl.TooltipTrigger';
