import type {
  ChangeEvent,
  ChangeEventHandler,
  ComponentPropsWithRef,
  FocusEventHandler,
  KeyboardEventHandler,
  MouseEvent,
  MouseEventHandler,
  ReactNode,
  Ref,
  SyntheticEvent,
} from 'react';

import type { ActivationHandler, ActivationHandlers } from '@/utils/react/noActivation';
import type { GivenRole } from '@/utils/types/types';

interface CheckboxBaseProps<E extends HTMLElement = HTMLElement> {
  /**
   * Whether the checkbox is checked (controlled). Pair it with `onCheckedChange` (or `onChange` on a
   * native input) to update it. Without it, the checkbox keeps its own state: the browser's on a native
   * input, the hook's on any other element.
   */
  checked?: boolean;
  /**
   * Whether the checkbox starts checked (uncontrolled).
   *
   * @default false
   */
  defaultChecked?: boolean;
  /**
   * Disables the checkbox: clicks and the keyboard do not change it, no handler that starts a
   * press or a key is called, and `data-disabled` is set.
   *
   * On a native `<input>` the `disabled` attribute is used, which also removes it from the tab order and
   * from the submitted form data. Combine it with `focusable` to keep it reachable with the keyboard.
   *
   * @default false
   */
  disabled?: boolean;
  /**
   * Controls whether the checkbox takes part in keyboard focus.
   *
   * - `undefined` (default): focusable, unless it is `disabled`.
   * - `true`: stays focusable while `disabled`. It is exposed with `aria-disabled="true"` instead of the
   *   `disabled` attribute, so assistive technologies can still reach it. Its value is still submitted,
   *   and `required` is left out: nobody could check it, and the form would never submit.
   * - `false`: removed from the tab order (`tabIndex={-1}`) but still clickable.
   */
  focusable?: boolean;
  /**
   * Shows the checkbox in the mixed state ("some, not all"), for example in a "select all" checkbox.
   *
   * It is visual and announced (`:indeterminate` on a native input, `aria-checked="mixed"` otherwise) but
   * it does not change `checked`. Activating the checkbox toggles `checked` as usual: update
   * `indeterminate` in `onCheckedChange`.
   *
   * @default false
   */
  indeterminate?: boolean;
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
   * Called with the new checked state when the user changes it (click, Space). Not called while
   * `disabled`.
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

interface CheckboxOwnProps {
  /**
   * The label. When present, the input and the label are wrapped in a
   * `<label class="jarl-checkbox-label">`, which gives the checkbox its accessible name and makes the
   * text clickable. Without it, only the `<input>` is rendered: label it yourself (`<label htmlFor>`,
   * `aria-label`...).
   */
  children?: ReactNode;
}

/**
 * Props of `Checkbox`: everything a native `<input type="checkbox">` accepts except `type`.
 * `ref` and `className` go to the `<input>`; the class is appended after `jarl-checkbox`.
 */
export type CheckboxProps = CheckboxOwnProps &
  CheckboxBaseProps<HTMLInputElement> &
  Omit<ComponentPropsWithRef<'input'>, keyof CheckboxBaseProps | keyof CheckboxOwnProps | 'type'>;

/**
 * Options of `useCheckbox`. Any other prop you pass is returned too, so you can spread the whole
 * result on your element.
 */
export interface UseCheckboxProps<E extends HTMLElement = HTMLElement>
  extends CheckboxBaseProps<E> {
  /**
   * Whether the element the returned props are spread on is a native `<input type="checkbox">`.
   *
   * - `true` (default): the browser owns the checked state, the keyboard and the form data. The hook
   *   adds the disabled, focusable, invalid and indeterminate semantics.
   * - `false`: any other element (`div`, `label`...). The hook adds `role="checkbox"`, `aria-checked`,
   *   `tabIndex`, `data-state`, the checked state and the keyboard (Space toggles it). The element does not
   *   take part in forms.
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
  /** The ref of the element. The hook returns it merged with its own (needed for `indeterminate`). */
  ref?: Ref<E>;
}

/**
 * What `useCheckbox` returns: the props you passed, without the ones it handles, plus the behavior.
 * Spread it on your element.
 */
export type UseCheckboxReturn<E extends HTMLElement, P extends UseCheckboxProps<E>> = Omit<
  P & UseCheckboxProps<E>,
  | 'ref'
  | 'defaultChecked'
  | 'onBlur'
  | 'onChange'
  | 'onKeyDown'
  | 'onKeyUp'
  | 'onClick'
  | 'invalid'
  | 'disabled'
  | 'focusable'
  | 'checked'
  | 'indeterminate'
  | 'onCheckedChange'
  | 'nativeInput'
  | 'role'
  | ActivationHandler
> &
  Omit<ActivationHandlers<P>, 'onClick' | 'onKeyDown' | 'onKeyUp'> & {
    'aria-checked'?: boolean | 'mixed';
    'aria-invalid': true | undefined;
    'aria-disabled': boolean | undefined;
    disabled: boolean | undefined;
    tabIndex: number | undefined;
    type?: 'checkbox';
    checked?: boolean;
    defaultChecked?: boolean;
    onChange?: (event: ChangeEvent<E>) => void;
    'data-state'?: 'checked' | 'unchecked' | 'indeterminate';
    'data-indeterminate'?: true;
    'data-disabled': true | undefined;
    'data-invalid': true | undefined;
    ref: (node: E | null) => () => void;
    onClick: (event: MouseEvent<E>) => void;
    onKeyDown: KeyboardEventHandler<E> | undefined;
    onKeyUp: KeyboardEventHandler<E> | undefined;
    onBlur: FocusEventHandler<E> | undefined;
  } & GivenRole<P, 'checkbox'>;
