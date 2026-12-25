/**
 * How the Jarl theme animates a tooltip (`data-animation`). Without one it is `shift`: it fades while it
 * moves away from the trigger, and only fades with reduced motion.
 */
export type TooltipAnimation = 'shift' | 'fade' | 'none';

/** The design options of the Jarl theme for a tooltip. `@jarl-ui/react` knows nothing about them. */
export interface TooltipThemeProps {
  animation?: TooltipAnimation;
  /** Whether it has an arrow that points at the trigger. */
  arrow?: boolean;
}

/** The `data-*` attributes that the Jarl theme styles. */
export interface TooltipThemeAttributes {
  'data-animation'?: TooltipAnimation;
  'data-arrow'?: true;
}
