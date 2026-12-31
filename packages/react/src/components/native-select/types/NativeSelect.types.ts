import type { ChangeEvent, ChangeEventHandler, ComponentPropsWithRef } from 'react';

interface NativeSelectOwnProps<V extends string, M extends boolean> {
  /**
   * The value chosen at first (uncontrolled), and the one `form.reset()` goes back to. An array with
   * `multiple`.
   */
  defaultValue?: NoInfer<M extends true ? readonly V[] : V>;
  /**
   * Disables the select: its value cannot be changed, no handler that starts a press or a key is called, and
   * `data-disabled` is set.
   *
   * The native `disabled` attribute is used, which also removes the select from the tab order and from the
   * submitted form data. Combine it with `focusable` to keep it reachable with the keyboard.
   *
   * @default false
   */
  disabled?: boolean;
  /**
   * Controls whether the select takes part in keyboard focus.
   *
   * - `undefined` (default): focusable, unless it is `disabled`.
   * - `true`: stays focusable while `disabled`. It is exposed with `aria-disabled="true"` instead of the
   *   `disabled` attribute, so assistive technologies can still reach it and its value is still submitted.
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
  /**
   * Lets the user choose several options, from a list in the page. A phone may show a closed field. `value`, `defaultValue` and
   * `onValueChange` use an array.
   *
   * @default false
   */
  multiple?: M;
  /** The native `change` event, before `onValueChange`. Not called while `disabled`. */
  onChange?: ChangeEventHandler<HTMLSelectElement>;
  /**
   * Called with the new value when the user chooses an option: an array with `multiple`. Not called while
   * `disabled`. Pair it with `value` to control the select.
   */
  onValueChange?: (
    value: NoInfer<M extends true ? V[] : V>,
    event: ChangeEvent<HTMLSelectElement>,
  ) => void;
  /**
   * The number of rows the list shows. With more than 1, the options are in the page, with no popup. A phone
   * may show a closed field.
   */
  size?: number;
  /** The value chosen (controlled): an array with `multiple`. Pair it with `onValueChange`. */
  value?: M extends true ? readonly V[] : V;
}

/**
 * Props of `NativeSelect`: everything a native `<select>` accepts. `ref` and `className` go to the
 * `<select>`; the class is appended after `jarl-input jarl-native-select`.
 */
export type NativeSelectProps<
  V extends string = string,
  M extends boolean = false,
> = NativeSelectOwnProps<V, M> &
  Omit<ComponentPropsWithRef<'select'>, keyof NativeSelectOwnProps<V, M>>;
