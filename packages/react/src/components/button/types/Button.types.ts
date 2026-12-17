import type {
  ComponentPropsWithRef,
  FocusEventHandler,
  KeyboardEventHandler,
  MouseEventHandler,
} from 'react';

interface ButtonBaseProps {
  disabled?: boolean;
  focusable?: boolean;
}

export type ButtonProps = ButtonBaseProps &
  Omit<ComponentPropsWithRef<'button'>, keyof ButtonBaseProps>;

export interface UseButtonProps extends ButtonBaseProps {
  nativeButton?: boolean;
  onBlur?: FocusEventHandler<HTMLElement>;
  onClick?: MouseEventHandler<HTMLElement>;
  onKeyDown?: KeyboardEventHandler<HTMLElement>;
  onKeyUp?: KeyboardEventHandler<HTMLElement>;
  type?: ComponentPropsWithRef<'button'>['type'];
}
