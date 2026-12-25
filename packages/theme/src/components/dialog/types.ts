/**
 * Where the Jarl theme places a dialog in the viewport (`data-placement`), in the writing direction:
 * `start` is the left in a left-to-right page.
 */
export type DialogPlacement =
  | 'center'
  | 'top'
  | 'bottom'
  | 'start'
  | 'end'
  | 'top-start'
  | 'top-end'
  | 'bottom-start'
  | 'bottom-end';

/** How the Jarl theme animates a dialog in and out (`data-animation`). Without one it fades. */
export type DialogAnimation = 'fade' | 'scale' | 'none';

/** The design options of the Jarl theme for a dialog. `@jarl-ui/react` knows nothing about them. */
export interface DialogThemeProps {
  animation?: DialogAnimation;
  placement?: DialogPlacement;
}

/** The `data-*` attributes that the Jarl theme styles. */
export interface DialogThemeAttributes {
  'data-animation'?: DialogAnimation;
  'data-placement'?: DialogPlacement;
}
