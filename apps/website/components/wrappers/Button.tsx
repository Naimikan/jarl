'use client';

import { type ButtonProps, Button as JarlButton } from '@jarl/react/button';
import type { ButtonColor, ButtonVariant } from '@jarl/theme';

type ThemedButtonProps = ButtonProps & {
  color?: ButtonColor;
  variant?: ButtonVariant;
};

export const Button = ({ color, variant, ...props }: ThemedButtonProps) => (
  <JarlButton data-color={color} data-variant={variant} {...props} />
);
