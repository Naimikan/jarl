import type {
  ChangeEventHandler,
  ComponentPropsWithRef,
  FocusEventHandler,
  HTMLAttributes,
  InputHTMLAttributes,
  KeyboardEventHandler,
  Ref,
  RefCallback,
} from 'react';

import type { ButtonProps } from '@/components/button/types/Button.types';
import type { RenderProp } from '@/utils/types/types';

/** What changed the value. */
export type InputNumberChangeReason =
  /** The user typed in the field. */
  | 'input'
  /**
   * Arrow keys, Page Up, Page Down, Home or End, or Enter when it rounded the value to the `format` or
   * brought it within `min` and `max`.
   */
  | 'keyboard'
  /** `InputNumberIncrement`, or `increment()` from the hook. */
  | 'increment'
  /** `InputNumberDecrement`, or `decrement()` from the hook. */
  | 'decrement'
  /** The mouse wheel, with `enableWheelChange`. */
  | 'wheel'
  /** The field lost focus and the value was rounded to the `format` or brought within the limits. */
  | 'blur'
  /** The form was reset. Only without `value`. */
  | 'reset';

export interface InputNumberChangeDetails {
  /** The event behind the change, when there is one. */
  event?: Event;
  reason: InputNumberChangeReason;
}

export interface UseInputNumberProps {
  /**
   * The number the field starts with (uncontrolled), and the one `form.reset()` goes back to.
   *
   * @default null
   */
  defaultValue?: number | null;
  /**
   * Disables the field and its stepper buttons, and sets `data-disabled`. No handler that starts a press, a
   * key, a cut, a paste or a drag is called. The native `disabled`
   * attribute is used, so the value is not submitted. Combine it with `focusable` to keep it
   * reachable with the keyboard.
   *
   * @default false
   */
  disabled?: boolean;
  /**
   * Lets the mouse wheel change the value while the field has focus and the pointer is over it. With
   * Ctrl held, or a pinch on a trackpad, it still zooms the page.
   *
   * @default false
   */
  enableWheelChange?: boolean;
  /**
   * Controls whether the field takes part in keyboard focus. See `Input`.
   */
  focusable?: boolean;
  /**
   * The `id` of the form the field belongs to, when it is outside the form. The hidden input is
   * submitted with it, and the field follows its `reset()`.
   */
  form?: string;
  /**
   * How the value is shown while the field does not have focus, with the options of
   * `Intl.NumberFormat` (`{ style: 'currency', currency: 'EUR' }`), in the field's `locale`. While
   * editing, the plain number is shown, without grouping; a percentage is edited as the number it
   * shows (15 for 0.15). A typed number is rounded to the decimals the format shows, or to those of
   * `step`, `min` and `max` when they have more. The formatted text is also the `aria-valuetext`.
   */
  format?: Intl.NumberFormatOptions;
  /** The `id` of the visible field. A generated one is used without it. */
  id?: string;
  /**
   * Marks the value as invalid: sets `aria-invalid="true"` and `data-invalid`. A value out of `min`
   * and `max` sets them too, and so does a text that is not a number, once the user is done typing. While they
   * type, only a number past the limit farther from 0 does: over `max`, or under `min` when it is negative.
   *
   * @default false
   */
  invalid?: boolean;
  /**
   * Keeps a typed number out of `min` and `max` when the user leaves the field or presses Enter, instead of
   * changing it to the limit. It stays invalid, and the browser does not submit the form with it unless the
   * field is read-only: say what is wrong in text. The arrow keys, the buttons and the wheel still stop at the limits.
   *
   * @default false
   */
  keepOutOfRange?: boolean;
  /**
   * How much Page Up and Page Down change the value.
   *
   * @default step * 10
   */
  largeStep?: number;
  /**
   * The locale the field shows and reads numbers in, with or without `format`: its decimal separator,
   * its digits, and the group separator it reads in what is typed (and shows with a `format`). In
   * `es-ES`, `2.5` shows as `2,5` and typing `1.234,5` gives `1234.5`. A `format` is shown in this
   * locale too (`1.234,50 €` in `de-DE`). Set it when the page is rendered on the server: without
   * it, the server's HTML uses `en-US` and the field switches to the browser's locale once the page
   * hydrates.
   *
   * @default the browser's locale
   */
  locale?: Intl.LocalesArgument;
  /**
   * The highest value. The arrow keys and the buttons stop at it, and a typed number over it is changed to it
   * on Enter or when the user leaves the field, unless `keepOutOfRange`.
   */
  max?: number;
  /**
   * The lowest value. The arrow keys and the buttons stop at it, and a typed number under it is changed to it
   * on Enter or when the user leaves the field, unless `keepOutOfRange`.
   */
  min?: number;
  /**
   * The name the number is submitted with. It goes to a hidden input that holds the plain number
   * (`1234.5`), not to the visible field, which may show it formatted.
   */
  name?: string;
  /** Called when the field loses focus, before a typed number is rounded or brought within the limits. */
  onBlur?: FocusEventHandler<HTMLInputElement>;
  /** The native `change` event of the visible field, with its text. Not called while `disabled`. */
  onChange?: ChangeEventHandler<HTMLInputElement>;
  /** Called when the field gets focus. */
  onFocus?: FocusEventHandler<HTMLInputElement>;
  /**
   * Called on key down, before Jarl's keys: call `event.preventDefault()` to cancel a step. Not called
   * while `disabled`.
   */
  onKeyDown?: KeyboardEventHandler<HTMLInputElement>;
  /**
   * Called with the new number, or `null` when the field is empty or its text is not a number yet
   * (`-`, `.`). Not called while `disabled` or `readOnly`, except to correct a number typed before or, in a
   * field without `value`, when the form is reset.
   */
  onValueChange?: (value: number | null, details: InputNumberChangeDetails) => void;
  /** The field can be focused and its value is submitted, but it cannot be changed. */
  readOnly?: boolean;
  /** The ref of the visible field. */
  ref?: Ref<HTMLInputElement>;
  /**
   * How much the arrow keys and the stepper buttons change the value. A step moves to the next value
   * of the grid `min + n * step` (or `n * step` without `min`), as `<input type="number">` does, and
   * also reaches a `max` that is not in the grid. Its decimals set the precision of each step.
   *
   * @default 1
   */
  step?: number;
  /**
   * The number (controlled), or `null` for an empty field. Pair it with `onValueChange` to update it.
   * Without it, the field keeps its own value.
   */
  value?: number | null;
}

/**
 * Props of `InputNumber`: those of `useInputNumber`, plus every prop of a native `<input>` except
 * `type`, `role`, the `aria-value*` it sets from the value and limits (`aria-valuetext` is yours to
 * pass, for a unit) and the ones it handles. `ref` and `className` go to the visible `<input>`; the
 * class is appended after `jarl-input jarl-input-number`.
 */
export type InputNumberProps = UseInputNumberProps &
  Omit<
    ComponentPropsWithRef<'input'>,
    | keyof UseInputNumberProps
    | 'type'
    | 'role'
    | 'aria-valuenow'
    | 'aria-valuemin'
    | 'aria-valuemax'
    | 'checked'
    | 'defaultChecked'
    | 'multiple'
    | 'accept'
    | 'list'
  >;

/** The props `useInputNumber` returns for the hidden input. */
export interface InputNumberHiddenInputProps {
  disabled?: boolean;
  form?: string;
  name?: string;
  type: 'hidden';
  value: string;
}

/** What `useInputNumber` returns. */
export interface UseInputNumberReturn {
  /** Whether `decrement()` would change the value: not at `min`, not disabled or read-only. */
  canDecrement: boolean;
  /** Whether `increment()` would change the value: not at `max`, not disabled or read-only. */
  canIncrement: boolean;
  /** Subtracts one `step`, within `min`. */
  decrement: () => void;
  /** The props of the hidden input that submits the number, or `null` without `name`. */
  hiddenInputProps: InputNumberHiddenInputProps | null;
  /** Adds one `step`, within `max`. */
  increment: () => void;
  /** The props to spread on the visible `<input>`. */
  inputProps: InputHTMLAttributes<HTMLInputElement> & {
    'data-disabled': true | undefined;
    'data-invalid': true | undefined;
    ref: RefCallback<HTMLInputElement>;
  };
  /** The current number, or `null`. */
  value: number | null;
}

/** What `InputNumber` registers in its `InputGroup` for the stepper parts. Internal. */
export interface InputNumberControl {
  canDecrement: boolean;
  canIncrement: boolean;
  decrement: () => void;
  focus: () => void;
  increment: () => void;
  inputId: string;
  kind: 'number';
}

/** The props a stepper part renders with, for its `render` prop. */
export type InputNumberStepperRenderProps = HTMLAttributes<HTMLElement> & {
  ref?: RefCallback<HTMLElement>;
};

/** Props of `InputNumberIncrement` and `InputNumberDecrement`: those of `Button`, plus `render`. */
export interface InputNumberStepperProps extends Omit<ButtonProps, 'ref'> {
  /**
   * Set to `false` when `render` renders something other than a `<button>`: the part then adds the
   * button role and keyboard. See `useButton`.
   *
   * @default true
   */
  nativeButton?: boolean;
  /** The element rendered: the default `<button>`, or the one in `render`. */
  ref?: Ref<HTMLElement>;
  /**
   * The element to render instead of the `<button>`, such as a themed `Button`, with its text and
   * its props. A function gets the props of the part to spread.
   */
  render?: RenderProp<InputNumberStepperRenderProps>;
}
