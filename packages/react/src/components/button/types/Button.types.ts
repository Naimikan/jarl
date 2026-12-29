import type {
  ComponentPropsWithRef,
  FocusEventHandler,
  KeyboardEventHandler,
  MouseEvent,
  MouseEventHandler,
} from 'react';

import type { ActivationHandler, ActivationHandlers } from '@/utils/react/noActivation';
import type { GivenRole } from '@/utils/types/types';

interface ButtonBaseProps<E extends HTMLElement = HTMLElement> {
  /**
   * Disables the button: clicks and keyboard activation are ignored, no handler that starts a press, a key, a
   * cut, a paste or a drag is called, and `data-disabled` is set.
   *
   * On a native `<button>` the `disabled` attribute is used, which also removes it from the tab order.
   * Combine it with `focusable` to keep it reachable with the keyboard.
   *
   * @default false
   */
  disabled?: boolean;
  /**
   * Controls whether the button takes part in keyboard focus.
   *
   * - `undefined` (default): focusable, unless it is `disabled`.
   * - `true`: stays focusable while `disabled`. It is exposed with `aria-disabled="true"` instead of the
   *   `disabled` attribute, so assistive technologies can still reach it (for example during a loading state).
   * - `false`: removed from the tab order (`tabIndex={-1}`) but still clickable.
   */
  focusable?: boolean;
  /**
   * Called when the element loses focus. It always runs, even when disabled.
   * It also clears `data-active` on non-native elements.
   */
  onBlur?: FocusEventHandler<E>;
  /**
   * Called when the button is activated: a click, or Enter/Space on non-native elements.
   * Not called while `disabled`.
   */
  onClick?: MouseEventHandler<E>;
  /**
   * Called on key down. Not called while `disabled`. On a non-native element it runs before Jarl's
   * keyboard handling: call `event.preventDefault()` to cancel the activation.
   */
  onKeyDown?: KeyboardEventHandler<E>;
  /**
   * Called on key up. Not called while `disabled`. On a non-native element it runs before Jarl's
   * keyboard handling: call `event.preventDefault()` to cancel the activation.
   */
  onKeyUp?: KeyboardEventHandler<E>;
  /**
   * The native `type` of the button. Only applied to native `<button>` elements.
   *
   * Unlike a plain `<button>`, it defaults to `"button"` so it never submits a surrounding form by
   * accident. Pass `"submit"` explicitly when you want that.
   *
   * @default 'button'
   */
  type?: ComponentPropsWithRef<'button'>['type'];
}

/**
 * Props of `Button`: everything a native `<button>` accepts, plus `focusable`.
 * `ref` and `className` are forwarded; the class is appended after `jarl-button`.
 */
export type ButtonProps = ButtonBaseProps<HTMLButtonElement> &
  Omit<ComponentPropsWithRef<'button'>, keyof ButtonBaseProps>;

/**
 * Options of `useButton`. Any other prop you pass is returned untouched, so you can spread the whole
 * result on your element. While `disabled`, the handlers that start something
 * (`onPointerDown`, `onDoubleClick`, `onPaste`...) are returned as `undefined`.
 */
export interface UseButtonProps extends ButtonBaseProps {
  /**
   * Whether the element the returned props are spread on is a native `<button>`.
   *
   * - `true` (default): the browser already handles the keyboard, so the hook only adds the
   *   disabled/focusable semantics and `type="button"`.
   * - `false`: any other element (`div`, `span`...). The hook adds `role="button"`, `tabIndex` and keyboard
   *   activation (Enter on key down, Space on key up).
   *
   * The hook cannot detect the element, so it must match what you render. Links (`<a>`) are not buttons:
   * style them with the `jarl-button` class instead.
   *
   * @default true
   */
  nativeButton?: boolean;
}

/**
 * What `useButton` returns: the props you passed, without the ones it handles, plus the behavior.
 * Spread it on your element.
 */
export type UseButtonReturn<P extends UseButtonProps> = Omit<
  P & UseButtonProps,
  | 'onBlur'
  | 'onKeyDown'
  | 'onKeyUp'
  | 'onClick'
  | 'disabled'
  | 'focusable'
  | 'type'
  | 'nativeButton'
  | 'role'
  | ActivationHandler
> &
  Omit<ActivationHandlers<P>, 'onClick' | 'onKeyDown' | 'onKeyUp'> & {
    'aria-disabled': boolean | undefined;
    disabled: boolean | undefined;
    tabIndex: number | undefined;
    type?: ComponentPropsWithRef<'button'>['type'];
    'data-disabled': true | undefined;
    'data-active': true | undefined;
    onClick: (event: MouseEvent<HTMLElement>) => void;
    onKeyDown: KeyboardEventHandler<HTMLElement> | undefined;
    onKeyUp: KeyboardEventHandler<HTMLElement> | undefined;
    onBlur: FocusEventHandler<HTMLElement> | undefined;
  } & GivenRole<P, 'button'>;
