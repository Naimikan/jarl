'use client';

import { type ButtonProps, Button as JarlButton } from '@jarl-ui/react/button';
import { type ButtonThemeProps, buttonTheme } from '@jarl-ui/theme';

type ThemedButtonProps = ButtonProps & ButtonThemeProps;

/** `@jarl-ui/react` has no `color` / `variant`: `@jarl-ui/theme` turns them into the `data-*` it styles. */
export const Button = ({ color, variant, ...props }: ThemedButtonProps) => (
  <JarlButton {...buttonTheme({ color, variant })} {...props} />
);
