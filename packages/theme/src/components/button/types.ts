/** Colors defined by `@jarl-ui/theme` for `.jarl-button` (`data-color`). */
export type ButtonColor =
  'gray' | 'blue' | 'cyan' | 'red' | 'orange' | 'green' | 'purple' | 'pink' | 'yellow';

/** Variants defined by `@jarl-ui/theme` for `.jarl-button` (`data-variant`). Without one you get the neutral button. */
export type ButtonVariant = 'solid' | 'outline' | 'ghost';

/** The design options of the Jarl theme for a button. `@jarl-ui/react` knows nothing about them. */
export interface ButtonThemeProps {
  color?: ButtonColor;
  variant?: ButtonVariant;
}

/** The `data-*` attributes that the Jarl theme styles. */
export interface ButtonThemeAttributes {
  'data-color'?: ButtonColor;
  'data-variant'?: ButtonVariant;
}
