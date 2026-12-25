import type { TooltipThemeAttributes, TooltipThemeProps } from './types';

/**
 * Turns the theme options of a tooltip into the `data-*` attributes that `@jarl-ui/theme` styles. Spread
 * the result on a `TooltipContent`, or on any element with the `jarl-tooltip` class.
 *
 * @example
 * <TooltipContent {...tooltipTheme({ arrow: true })}>Archive</TooltipContent>
 */
export const tooltipTheme = ({
  animation,
  arrow,
}: TooltipThemeProps = {}): TooltipThemeAttributes => ({
  'data-animation': animation,
  'data-arrow': arrow || undefined,
});
