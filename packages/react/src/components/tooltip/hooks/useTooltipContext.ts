import { useContext } from 'react';

import { TooltipContext } from '../contexts/Tooltip.context';
import type { UseTooltipReturn } from '../types/Tooltip.types';

export const useTooltipContext = (part: string): UseTooltipReturn => {
  const tooltip = useContext(TooltipContext);

  if (!tooltip) {
    throw new Error(`Jarl: ${part} must be used inside a Tooltip.`);
  }

  return tooltip;
};
