import type {
  ChangeEvent,
  ChangeEventHandler,
  ComponentPropsWithRef,
  KeyboardEventHandler,
  Ref,
  RefCallback,
} from 'react';

import type { ActivationHandler, ActivationHandlers } from '@/utils/react/noActivation';

/** The text types `Input` accepts. Numbers go to `InputNumber`. */
export type InputType = 'email' | 'password' | 'search' | 'tel' | 'text' | 'url';

interface InputBaseProps<E extends HTMLInputElement | HTMLTextAreaElement> {
  /**
   * Disables the field: it cannot be edited, no handler that starts a press, a key, a cut, a paste or a
   * drag is called, and `data-disabled` is set.
   *
   * The native `disabled` attribute is used, which also removes the field from the tab order and from
   * the submitted form data. Combine it with `focusable` to keep it reachable with the keyboard.
   *
   * @default false
   */
  disabled?: boolean;
  /**
   * Controls whether the field takes part in keyboard focus.
   *
   * - `undefined` (default): focusable, unless it is `disabled`.
   * - `true`: stays focusable while `disabled`. It is exposed with `aria-disabled="true"` and
   *   `readOnly` instead of the `disabled` attribute, so assistive technologies can still reach it and
   *   its value is still submitted.
   * - `false`: removed from the tab order (`tabIndex={-1}`).
   */
  focusable?: boolean;
  /**
   * Marks the value as invalid: sets `aria-invalid="true"` and `data-invalid`. Describe the error with
   * `aria-describedby` or `aria-errormessage`.
   *
   * @default false
   */
  invalid?: boolean;
  /** The native `change` event, before `onValueChange`. Not called while `disabled`. */
  onChange?: ChangeEventHandler<E>;
  /** The native `keydown` event. Not called while `disabled`. */
  onKeyDown?: KeyboardEventHandler<E>;
  /**
   * Called with the new value when the user edits the field. Not called while `disabled`. Pair it with
   * `value` to control the field.
   */
  onValueChange?: (value: string, event: ChangeEvent<E>) => void;
  /** Makes the field read-only: it can be focused and its value is submitted, but not edited. */
  readOnly?: boolean;
  /** The ref of the element. The hook returns it merged with the one `InputGroup` needs. */
  ref?: Ref<E>;
}

/**
 * Props of `Input`: everything a native `<input>` accepts, with `type` limited to the text types.
 * `ref` and `className` go to the `<input>`; the class is appended after `jarl-input`.
 */
export type InputProps = InputBaseProps<HTMLInputElement> &
  Omit<ComponentPropsWithRef<'input'>, keyof InputBaseProps<HTMLInputElement> | 'type'> & {
    /**
     * The kind of text the field holds. It changes the virtual keyboard and the browser's validation.
     *
     * @default 'text'
     */
    type?: InputType;
  };

/**
 * Options of `useInput`. Any other prop you pass is returned too, so you can spread the whole
 * result on your `<input>` or `<textarea>`.
 */
export type UseInputProps<E extends HTMLInputElement | HTMLTextAreaElement = HTMLInputElement> =
  InputBaseProps<E>;

/**
 * What `useInput` returns: the props you passed, without the ones it handles, plus the behavior.
 * Spread it on your element.
 */
export type UseInputReturn<
  E extends HTMLInputElement | HTMLTextAreaElement,
  P extends UseInputProps<E>,
> = Omit<
  P & UseInputProps<E>,
  | 'ref'
  | 'disabled'
  | 'focusable'
  | 'invalid'
  | 'readOnly'
  | 'onChange'
  | 'onValueChange'
  | ActivationHandler
> &
  Omit<ActivationHandlers<P>, 'onKeyDown'> & {
    'aria-disabled': boolean | undefined;
    'aria-invalid': true | undefined;
    disabled: boolean | undefined;
    readOnly: true | undefined;
    tabIndex: number | undefined;
    'data-disabled': true | undefined;
    'data-invalid': true | undefined;
    onChange: (event: ChangeEvent<E>) => void;
    onKeyDown?: KeyboardEventHandler<E>;
    ref: RefCallback<E>;
  };

/**
 * Props of `InputGroup`: everything a `<div>` accepts. `ref` and `className` go to the `<div>`; the
 * class is appended after `jarl-input-group`.
 */
export type InputGroupProps = ComponentPropsWithRef<'div'>;

/**
 * Props of `InputGroupAddon`: everything a `<div>` accepts. `ref` and `className` go to the `<div>`;
 * the class is appended after `jarl-input-group-addon`.
 */
export type InputGroupAddonProps = ComponentPropsWithRef<'div'>;
