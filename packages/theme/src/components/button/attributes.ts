import type { ButtonThemeAttributes, ButtonThemeProps } from './types';

/**
 * Turns the theme options of a button into the `data-*` attributes that `@jarl-ui/theme` styles.
 *
 * The headless `Button` from `@jarl-ui/react` has no `color` or `variant` props: the theme owns that
 * vocabulary. Spread the result on a `Button`, or on any element with the `jarl-button` class.
 *
 * @example
 * <Button {...buttonTheme({ color: 'blue', variant: 'outline' })}>Save</Button>
 *
 * @example
 * <a className="jarl-button" {...buttonTheme({ color: 'blue' })} href="/docs">Docs</a>
 */
export const buttonTheme = ({ color, variant }: ButtonThemeProps = {}): ButtonThemeAttributes => ({
  'data-color': color,
  'data-variant': variant,
});
