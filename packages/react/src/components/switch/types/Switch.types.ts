import type {
  ChangeEventHandler,
  ComponentPropsWithRef,
  FocusEventHandler,
  KeyboardEventHandler,
  MouseEventHandler,
  ReactNode,
  Ref,
  SyntheticEvent,
} from 'react';

import type { UseCheckboxReturn } from '@/components/checkbox/types/Checkbox.types';

interface SwitchBaseProps<E extends HTMLElement = HTMLElement> {
  /**
   * Whether the switch is on (controlled). Pair it with `onCheckedChange` (or `onChange` on a native
   * input) to update it. Without it, the switch keeps its own state: the browser's on a native input, the
   * hook's on any other element.
   */
  checked?: boolean;
  /**
   * Whether the switch starts on (uncontrolled).
   *
   * @default false
   */
  defaultChecked?: boolean;
  /**
   * Disables the switch: clicks and the keyboard do not change it, no handler that starts a
   * press or a key is called, and `data-disabled` is set.
   *
   * On a native `<input>` the `disabled` attribute is used, which also removes it from the tab order and
   * from the submitted form data. Combine it with `focusable` to keep it reachable with the keyboard.
   *
   * @default false
   */
  disabled?: boolean;
  /**
   * Controls whether the switch takes part in keyboard focus.
   *
   * - `undefined` (default): focusable, unless it is `disabled`.
   * - `true`: stays focusable while `disabled`. It is exposed with `aria-disabled="true"` instead of the
   *   `disabled` attribute, so assistive technologies can still reach it. Its value is still submitted,
   *   and `required` is left out: nobody could turn it on, and the form would never submit.
   * - `false`: removed from the tab order (`tabIndex={-1}`) but still clickable.
   */
  focusable?: boolean;
  /**
   * Marks the value as invalid: sets `aria-invalid="true"` and `data-invalid`. Describe the error with
   * `aria-describedby` or `aria-errormessage`.
   *
   * @default false
   */
  invalid?: boolean;
  /**
   * Called when the element loses focus. It always runs, even when disabled.
   */
  onBlur?: FocusEventHandler<E>;
  /**
   * Called with the new state when the user changes it (click, Space). Not called while `disabled`.
   */
  onCheckedChange?: (checked: boolean, event: SyntheticEvent<E>) => void;
  /**
   * Called on click, before Jarl's own handling. Call `event.preventDefault()` to cancel the change.
   * Not called while `disabled`.
   */
  onClick?: MouseEventHandler<E>;
  /**
   * Called on key down. Not called while `disabled`. On a non-native element it runs before Jarl's
   * keyboard handling: call `event.preventDefault()` to cancel the change.
   */
  onKeyDown?: KeyboardEventHandler<E>;
  /**
   * Called on key up. Not called while `disabled`. On a non-native element it runs before Jarl's
   * keyboard handling: call `event.preventDefault()` to cancel the change.
   */
  onKeyUp?: KeyboardEventHandler<E>;
}

interface SwitchOwnProps {
  /**
   * The label. When present, the input and the label are wrapped in a
   * `<label class="jarl-switch-label">`, which gives the switch its accessible name and makes the text
   * clickable. Without it, only the `<input>` is rendered: label it yourself (`<label>`, `aria-label`...),
   * as you have to inside a `SwitchControl`.
   */
  children?: ReactNode;
}

/**
 * Props of `Switch`: everything a native `<input type="checkbox">` accepts except `type` and `role`.
 * `ref` and `className` go to the `<input>`; the class is appended after `jarl-switch`.
 */
export type SwitchProps = SwitchOwnProps &
  SwitchBaseProps<HTMLInputElement> &
  Omit<
    ComponentPropsWithRef<'input'>,
    keyof SwitchBaseProps | keyof SwitchOwnProps | 'role' | 'type'
  >;

/**
 * Props of `SwitchControl`: everything a `<span>` accepts. `ref` and `className` go to the `<span>`; the
 * class is appended after `jarl-switch-control`.
 */
export type SwitchControlProps = ComponentPropsWithRef<'span'>;

/**
 * Props of `SwitchThumb`: everything a `<span>` accepts. `ref` and `className` go to the `<span>`; the
 * class is appended after `jarl-switch-thumb`.
 */
export type SwitchThumbProps = ComponentPropsWithRef<'span'>;

/**
 * Options of `useSwitch`. Any other prop you pass is returned too, so you can spread the whole
 * result on your element.
 */
export interface UseSwitchProps<E extends HTMLElement = HTMLElement> extends SwitchBaseProps<E> {
  /**
   * Whether the element the returned props are spread on is a native `<input type="checkbox">`.
   *
   * - `true` (default): the browser owns the state, the keyboard and the form data. The hook adds
   *   `role="switch"` and the disabled, focusable and invalid semantics.
   * - `false`: any other element (`div`, `span`...). The hook also adds `aria-checked`, `tabIndex`,
   *   `data-state`, the state and the keyboard (Space toggles it). The element does not take part in forms.
   *
   * The hook cannot detect the element, so it must match what you render.
   *
   * @default true
   */
  nativeInput?: boolean;
  /**
   * The native `change` event of the input, before `onCheckedChange`. Not called while `disabled` or
   * when the click was cancelled. Only for a native input: use `onCheckedChange` on other elements.
   */
  onChange?: ChangeEventHandler<E>;
  /** The ref of the element. The hook returns it merged with its own. */
  ref?: Ref<E>;
}

/**
 * What `useSwitch` returns: the props you passed, without the ones it handles, plus the behavior. Spread
 * it on your element.
 */
export type UseSwitchReturn<E extends HTMLElement, P extends UseSwitchProps<E>> = Omit<
  UseCheckboxReturn<E, P>,
  'aria-checked' | 'data-indeterminate' | 'data-state' | 'role' | 'type'
> & {
  role: 'switch';
  'aria-checked'?: boolean;
  'data-state'?: 'checked' | 'unchecked';
} & (P extends { nativeInput: false } ? unknown : { type?: 'checkbox' });
