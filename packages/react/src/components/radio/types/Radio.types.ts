import type {
  ChangeEvent,
  ChangeEventHandler,
  ComponentPropsWithRef,
  FocusEvent,
  FocusEventHandler,
  KeyboardEventHandler,
  MouseEvent,
  MouseEventHandler,
  ReactNode,
  Ref,
  SyntheticEvent,
} from 'react';

interface RadioBaseProps {
  /**
   * Whether the radio is chosen (controlled), for a radio with no `RadioGroup`. In a group, use the
   * `value` of the group.
   */
  checked?: boolean;
  /**
   * Whether the radio starts chosen (uncontrolled), for a radio with no `RadioGroup`. In a group, use the
   * `defaultValue` of the group.
   *
   * @default false
   */
  defaultChecked?: boolean;
  /**
   * Disables the radio: nobody can choose it, the arrow keys skip it, no handler that starts a press or
   * a key is called, and `data-disabled` is set. Combine it with `focusable` to keep it reachable with the
   * keyboard.
   *
   * @default false
   */
  disabled?: boolean;
  /**
   * Controls whether the radio takes part in keyboard focus.
   *
   * - `undefined` (default): focusable, unless it is `disabled`.
   * - `true`: stays focusable while `disabled`. It is exposed with `aria-disabled="true"` instead of the
   *   `disabled` attribute, so the arrow keys and assistive technologies can still reach it, and reaching
   *   it does not choose it.
   * - `false`: removed from the tab order (`tabIndex={-1}`) but still clickable.
   */
  focusable?: boolean;
  /**
   * Shows the radio as invalid, with `data-invalid`. In a `RadioGroup`, use the `invalid` of the group:
   * it is what assistive technologies announce, as ARIA has no invalid state for a single radio.
   *
   * @default the one of the group, or `false`
   */
  invalid?: boolean;
  /**
   * The name of the group in the form. The browser joins the radios with the same `name`: one choice, and
   * one stop for the Tab key. In a `RadioGroup`, use the `name` of the group.
   *
   * @default the one of the group
   */
  name?: string;
  /** Called when the element loses focus. It always runs, even when disabled. */
  onBlur?: FocusEventHandler<HTMLInputElement>;
  /**
   * The native `change` event of the input, before `onCheckedChange`. Not called while `disabled` or when
   * the click was cancelled.
   */
  onChange?: ChangeEventHandler<HTMLInputElement>;
  /**
   * Called when the user chooses this radio, with `true`. Nothing is called on the one that is no longer
   * chosen, as in the browser: in a group, use its `onValueChange`.
   */
  onCheckedChange?: (checked: boolean, event: SyntheticEvent<HTMLInputElement>) => void;
  /**
   * Called on click, and when the arrow keys or Space choose the radio. Call `event.preventDefault()` to
   * cancel the choice. Not called while `disabled`.
   */
  onClick?: MouseEventHandler<HTMLInputElement>;
  /** Called on key down. Not called while `disabled`. */
  onKeyDown?: KeyboardEventHandler<HTMLInputElement>;
  /** Called on key up. Not called while `disabled`. */
  onKeyUp?: KeyboardEventHandler<HTMLInputElement>;
  /** The value of the group when this radio is chosen, and the one the form sends. */
  value: string;
}

interface RadioOwnProps {
  /**
   * The label. When present, the input and the label are wrapped in a `<label class="jarl-radio-label">`,
   * which gives the radio its accessible name and makes the text clickable. Without it, only the `<input>`
   * is rendered: label it yourself (`<label>`, `aria-label`...).
   */
  children?: ReactNode;
}

/**
 * Props of `Radio`: everything a native `<input type="radio">` accepts except `type`. `ref` and
 * `className` go to the `<input>`; the class is appended after `jarl-radio`.
 */
export type RadioProps = RadioOwnProps &
  RadioBaseProps &
  Omit<ComponentPropsWithRef<'input'>, keyof RadioBaseProps | keyof RadioOwnProps | 'type'>;

interface RadioGroupOwnProps<V extends string> {
  /** The radios, with anything around them. */
  children?: ReactNode;
  /** The value chosen at first (uncontrolled), and the one `form.reset()` goes back to. */
  defaultValue?: NoInfer<V>;
  /**
   * Disables every radio, as the native `<fieldset disabled>`: they leave the tab order and the form data,
   * also the ones that are `focusable`.
   *
   * @default false
   */
  disabled?: boolean;
  /**
   * Marks the choice as invalid: sets `aria-invalid="true"` and `data-invalid` on the group, and
   * `data-invalid` on each radio.
   *
   * @default false
   */
  invalid?: boolean;
  /**
   * The name of the value in the form. Without it, the group generates one so that the radios work
   * together: set it when the form is sent.
   */
  name?: string;
  /** Called with the value of the radio that the user chooses. */
  onValueChange?: (value: NoInfer<V>, event: SyntheticEvent<HTMLInputElement>) => void;
  /**
   * The form is not sent until a radio is chosen. It is announced on the group.
   *
   * @default false
   */
  required?: boolean;
  /**
   * The value chosen (controlled), or `null` for none. Pair it with `onValueChange`. Without it, the
   * browser keeps the value.
   */
  value?: V | null;
}

/**
 * Props of `RadioGroup`: everything a `<fieldset>` accepts except `form` and `role`. `ref` and `className`
 * go to the `<fieldset>`; the class is appended after `jarl-radio-group`.
 */
export type RadioGroupProps<V extends string = string> = RadioGroupOwnProps<V> &
  Omit<ComponentPropsWithRef<'fieldset'>, keyof RadioGroupOwnProps<V> | 'form' | 'role'>;

/**
 * Options of `useRadio`. Any other prop you pass is returned too, so you can spread the whole result on
 * your `<input>`.
 */
export interface UseRadioProps extends RadioBaseProps {
  /** Ids of elements that describe the radio. The ones of its `Field` and its group are added after them. */
  'aria-describedby'?: string | undefined;
  /** The ref of the element. The hook returns it merged with its own. */
  ref?: Ref<HTMLInputElement>;
  /** Whether a radio of the group has to be chosen. In a group, use the `required` of the group. */
  required?: boolean;
}

/**
 * What `useRadio` returns: the props you passed, without the ones it handles, plus the behavior. Spread it
 * on an `<input>`.
 */
export type UseRadioReturn<P extends UseRadioProps> = Omit<
  P,
  keyof UseRadioProps | 'aria-disabled' | 'tabIndex' | 'type'
> & {
  'aria-describedby': string | undefined;
  'aria-disabled': boolean | undefined;
  checked: boolean | undefined;
  'data-disabled': true | undefined;
  'data-focus-visible': true | undefined;
  'data-invalid': true | undefined;
  defaultChecked: boolean | undefined;
  disabled: boolean | undefined;
  name: string | undefined;
  onBlur: (event: FocusEvent<HTMLInputElement>) => void;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onClick: (event: MouseEvent<HTMLInputElement>) => void;
  onKeyDown: KeyboardEventHandler<HTMLInputElement> | undefined;
  onKeyUp: KeyboardEventHandler<HTMLInputElement> | undefined;
  ref: (node: HTMLInputElement | null) => () => void;
  required: boolean | undefined;
  tabIndex: number | undefined;
  type: 'radio';
  value: string;
};
