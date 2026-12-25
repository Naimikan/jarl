import { type Context, createContext } from 'react';

import type { UseTooltipReturn } from '../types/Tooltip.types';

export const TooltipContext: Context<UseTooltipReturn | null> =
  createContext<UseTooltipReturn | null>(null);
