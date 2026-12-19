'use client';

import { type ButtonProps, Button as JarlButton } from '@jarl/react/button';
import { type ButtonThemeProps, buttonTheme } from '@jarl/theme';

type ThemedButtonProps = ButtonProps & ButtonThemeProps;

/** `@jarl/react` has no `color` / `variant`: `@jarl/theme` turns them into the `data-*` it styles. */
export const Button = ({ color, variant, ...props }: ThemedButtonProps) => (
  <JarlButton {...buttonTheme({ color, variant })} {...props} />
);
