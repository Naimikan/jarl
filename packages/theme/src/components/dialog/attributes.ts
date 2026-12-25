import type { DialogThemeAttributes, DialogThemeProps } from './types';

/**
 * Turns the theme options of a dialog into the `data-*` attributes that `@jarl-ui/theme` styles. Spread
 * the result on a `DialogContent`, or on any element with the `jarl-dialog` class.
 *
 * @example
 * <DialogContent {...dialogTheme({ placement: 'top', animation: 'scale' })}>…</DialogContent>
 */
export const dialogTheme = ({
  animation,
  placement,
}: DialogThemeProps = {}): DialogThemeAttributes => ({
  'data-animation': animation,
  'data-placement': placement,
});
