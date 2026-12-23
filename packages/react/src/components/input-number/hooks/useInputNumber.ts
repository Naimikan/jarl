'use client';

import {
  type ChangeEvent,
  type FocusEvent,
  type KeyboardEvent,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

import { InputGroupContext } from '@/components/input/contexts/InputGroup.context';
import { useInput } from '@/components/input/hooks/useInput';
import { useLatest } from '@/hooks/useLatest';
import { composeEventHandlers } from '@/utils/react/composeEventHandlers';
import { composeRefs } from '@/utils/react/composeRefs';

import { clamp } from '../helpers/clamp';
import { getNumberSymbols } from '../helpers/getNumberSymbols';
import { getPrecision } from '../helpers/getPrecision';
import { parseNumber } from '../helpers/parseNumber';
import { sanitizeNumber } from '../helpers/sanitizeNumber';
import type {
  InputNumberChangeReason,
  InputNumberControl,
  InputNumberProps,
  UseInputNumberReturn,
} from '../types/InputNumber.types';

const round = (value: number, precision: number) => Number(value.toFixed(Math.min(precision, 100)));

const subscribeToNothing = () => () => {};

// The locale of the server's HTML when `locale` is not set, so the first render in the browser
// matches it. React does not update an input's value on hydration, so a mismatch would stay.
const SERVER_LOCALE = 'en-US';

/**
 * The behavior of `InputNumber` with no markup and no styles: a text field with the WAI-ARIA
 * spinbutton pattern. Spread `inputProps` on an `<input>`, and `hiddenInputProps` on an
 * `<input type="hidden">` so forms get the plain number.
 *
 * Inside an `InputGroup`, it also drives the `InputNumberIncrement` and `InputNumberDecrement` beside
 * it. Outside one, build your own buttons with `increment`, `decrement`, `canIncrement` and
 * `canDecrement`.
 *
 * @example
 * const Rating = (props) => {
 *   const { inputProps, hiddenInputProps } = useInputNumber({ min: 0, max: 5, ...props });
 *
 *   return (
 *     <>
 *       <input className="rating" {...inputProps} />
 *       {hiddenInputProps && <input {...hiddenInputProps} />}
 *     </>
 *   );
 * };
 *
 * @see https://naimikan.github.io/jarl/docs/components/input-number
 */
export const useInputNumber = (props: InputNumberProps): UseInputNumberReturn => {
  const {
    value: valueProp,
    defaultValue = null,
    onValueChange,
    min = Number.NEGATIVE_INFINITY,
    max = Number.POSITIVE_INFINITY,
    step: stepProp = 1,
    largeStep: largeStepProp,
    format,
    locale,
    enableWheelChange = false,
    disabled = false,
    focusable,
    invalid = false,
    readOnly = false,
    name,
    form,
    id: idProp,
    ref,
    onChange,
    onKeyDown,
    onFocus,
    onBlur,
    'aria-invalid': ariaInvalid,
    'aria-valuetext': ariaValueText,
    ...rest
  } = props;

  const generatedId = useId();
  const id = idProp ?? generatedId;

  const step = stepProp > 0 ? stepProp : 1;
  const largeStep = largeStepProp !== undefined && largeStepProp > 0 ? largeStepProp : step * 10;

  const isControlled = valueProp !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState<number | null>(defaultValue);
  const rawValue = isControlled ? valueProp : uncontrolledValue;
  const value = rawValue !== null && Number.isFinite(rawValue) ? rawValue : null;

  const [focused, setFocused] = useState(false);
  // What the user typed, until a step or a blur replaces it; `null` shows the value.
  const [editText, setEditText] = useState<string | null>(null);

  const elementRef = useRef<HTMLInputElement | null>(null);
  const mergedRef = useMemo(() => composeRefs(ref, elementRef), [ref]);

  const locked = disabled || readOnly;
  const finite = (limit: number) => (Number.isFinite(limit) ? limit : 0);
  const precision = Math.max(
    getPrecision(step),
    getPrecision(finite(min)),
    getPrecision(finite(max)),
  );

  const hydrated = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
  const resolvedLocale = locale ?? (hydrated ? undefined : SERVER_LOCALE);
  const localeKey = String(resolvedLocale);
  const formatKey = format ? JSON.stringify(format) : '';

  // Keyed by strings: `format` and `locale` are often new objects each render.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `localeKey` and `formatKey` stand for them.
  const { formatter, plainFormatter, symbols } = useMemo(() => {
    const plain = new Map<number, Intl.NumberFormat>();

    return {
      formatter: format ? new Intl.NumberFormat(resolvedLocale, format) : null,
      plainFormatter: (digits: number) => {
        let cached = plain.get(digits);

        if (!cached) {
          cached = new Intl.NumberFormat(resolvedLocale, {
            useGrouping: false,
            minimumFractionDigits: digits,
            maximumFractionDigits: digits,
          });
          plain.set(digits, cached);
        }

        return cached;
      },
      symbols: getNumberSymbols(resolvedLocale),
    };
  }, [localeKey, formatKey]);

  // A percentage is edited as the number it shows: 15 for 0.15.
  const percent = format?.style === 'percent';
  const editPrecision = percent ? Math.max(0, precision - 2) : precision;
  const toEdited = (number: number) =>
    percent ? round(number * 100, Math.max(0, getPrecision(number) - 2)) : number;
  const fromEdited = (number: number) =>
    percent ? round(number / 100, getPrecision(number) + 2) : number;

  /** The value as the field shows it while editing: in the locale, with no grouping. */
  const plainText = (number: number | null) => {
    if (number === null) {
      return '';
    }

    const edited = toEdited(number);

    return plainFormatter(Math.min(Math.max(editPrecision, getPrecision(edited)), 100)).format(
      edited,
    );
  };

  const readText = (text: string) => {
    const parsed = parseNumber(text, symbols);

    return parsed === null ? null : fromEdited(parsed);
  };

  const commit = (next: number | null, reason: InputNumberChangeReason, event?: Event) => {
    if (Object.is(next, value)) {
      return;
    }

    if (!isControlled) {
      setUncontrolledValue(next);
    }

    onValueChange?.(next, { reason, event });
  };

  const setTo = (next: number | null, reason: InputNumberChangeReason, event?: Event) => {
    if (locked) {
      return;
    }

    setEditText(null);
    commit(next, reason, event);
  };

  /**
   * One `step` up or down moves to the next value of the grid `min + n * step`, as
   * `<input type="number">` does: from 3, with `min` 0 and `step` 2, up is 4. A `largeStep` adds
   * as is.
   */
  const stepBy = (amount: number, reason: InputNumberChangeReason, event?: Event) => {
    if (value === null) {
      setTo(clamp(0, min, max), reason, event);

      return;
    }

    const digits = Math.max(precision, getPrecision(value), getPrecision(amount));
    let next = value + amount;

    if (Math.abs(amount) === step) {
      const base = finite(min);
      const steps = (value - base) / step;
      const nearest = Math.round(steps);
      const aligned = Math.abs(steps - nearest) < 1e-9;
      const target = aligned
        ? nearest + Math.sign(amount)
        : amount > 0
          ? Math.ceil(steps)
          : Math.floor(steps);

      next = base + target * step;
    }

    setTo(clamp(round(next, digits), min, max), reason, event);
  };

  const canIncrement = !locked && (value === null || value < max);
  const canDecrement = !locked && (value === null || value > min);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const element = event.currentTarget;
    const raw = element.value;
    const text = sanitizeNumber(raw, symbols);
    const caret = sanitizeNumber(
      raw.slice(0, element.selectionStart ?? raw.length),
      symbols,
    ).length;

    setEditText(text);
    onChange?.(event);

    // Drops the rejected characters here: when React does it, the caret jumps to the end.
    if (text !== raw && element.value === raw) {
      element.value = text;
      element.setSelectionRange(caret, caret);
    }

    commit(readText(text), 'input', event.nativeEvent);
  };

  const handleFocus = (event: FocusEvent<HTMLInputElement>) => {
    onFocus?.(event);

    const element = event.currentTarget;
    const text = plainText(value);

    // Tab selects the text, and a change of the text loses the selection: what is typed next would
    // be added to the number instead of replacing it.
    if (element.value !== text) {
      const selected =
        element.selectionStart === 0 && element.selectionEnd === element.value.length;

      element.value = text;

      if (selected) {
        element.select();
      }
    }

    setFocused(true);
  };

  const handleBlur = (event: FocusEvent<HTMLInputElement>) => {
    onBlur?.(event);

    const text = editText;

    setFocused(false);
    setEditText(null);

    if (locked || text === null) {
      return;
    }

    const parsed = readText(text);

    commit(parsed === null ? null : clamp(parsed, min, max), 'blur', event.nativeEvent);
  };

  const handleKeyDown = composeEventHandlers<KeyboardEvent<HTMLInputElement>>(
    onKeyDown,
    (event) => {
      // With a modifier, the keys keep their text meaning (Cmd+ArrowUp moves the caret on macOS,
      // Shift+Home selects).
      if (
        locked ||
        event.nativeEvent.isComposing ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey
      ) {
        return;
      }

      const native = event.nativeEvent;

      switch (event.key) {
        case 'ArrowUp':
          stepBy(step, 'keyboard', native);
          break;
        case 'ArrowDown':
          stepBy(-step, 'keyboard', native);
          break;
        case 'PageUp':
          stepBy(largeStep, 'keyboard', native);
          break;
        case 'PageDown':
          stepBy(-largeStep, 'keyboard', native);
          break;
        case 'Home':
          if (!Number.isFinite(min)) {
            return;
          }

          setTo(min, 'keyboard', native);
          break;
        case 'End':
          if (!Number.isFinite(max)) {
            return;
          }

          setTo(max, 'keyboard', native);
          break;
        default:
          return;
      }

      event.preventDefault();
    },
  );

  const actions = useLatest({
    decrement: () => stepBy(-step, 'decrement'),
    increment: () => stepBy(step, 'increment'),
    reset: (event: Event) => {
      setEditText(null);
      commit(defaultValue, 'reset', event);
    },
    wheel: (event: WheelEvent) => stepBy(event.deltaY < 0 ? step : -step, 'wheel', event),
  });

  // The wheel listener must not be passive to keep the page from scrolling, and React's is.
  useEffect(() => {
    const element = elementRef.current;

    if (!(element && enableWheelChange)) {
      return;
    }

    const handleWheel = (event: WheelEvent) => {
      if (element !== document.activeElement || event.deltaY === 0) {
        return;
      }

      event.preventDefault();
      actions.current.wheel(event);
    };

    element.addEventListener('wheel', handleWheel, { passive: false });

    return () => element.removeEventListener('wheel', handleWheel);
  }, [enableWheelChange]);

  // The visible field has no `name`, so the browser cannot reset it: follow the form's reset.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `form` moves the field to another form.
  useEffect(() => {
    const formElement = elementRef.current?.form;

    if (!formElement) {
      return;
    }

    // After the event, so a consumer's `onReset` that calls `preventDefault()` keeps the value.
    const handleReset = (event: Event) =>
      queueMicrotask(() => {
        if (!event.defaultPrevented) {
          actions.current.reset(event);
        }
      });

    formElement.addEventListener('reset', handleReset);

    return () => formElement.removeEventListener('reset', handleReset);
  }, [form]);

  const group = useContext(InputGroupContext);

  const control = useMemo<InputNumberControl>(
    () => ({
      kind: 'number',
      canDecrement,
      canIncrement,
      decrement: () => actions.current.decrement(),
      focus: () => elementRef.current?.focus(),
      increment: () => actions.current.increment(),
      inputId: id,
    }),
    [canDecrement, canIncrement, id],
  );

  useLayoutEffect(() => {
    if (!group) {
      return;
    }

    group.control.set(control);

    return () => group.control.set(null);
  }, [group, control]);

  const fieldProps = useInput<HTMLInputElement>({
    ...rest,
    disabled,
    focusable,
    invalid,
    readOnly,
    ref: mergedRef,
    onChange: handleChange,
  });

  const outOfRange = value !== null && (value < min || value > max);

  const formatDigits = formatter?.resolvedOptions().maximumFractionDigits ?? 0;
  const decimal = editPrecision > 0 || formatDigits > 0;

  const formatted = formatter && value !== null ? formatter.format(value) : undefined;
  // The typed text, while it still reads as the value: a parent that rejects it, or a value
  // changed from outside, shows the value instead.
  const typed = editText !== null && Object.is(readText(editText), value) ? editText : null;
  const displayText = typed ?? (focused ? plainText(value) : (formatted ?? plainText(value)));

  return {
    inputProps: {
      autoComplete: 'off',
      inputMode: decimal ? 'decimal' : 'numeric',
      spellCheck: false,
      ...fieldProps,
      id,
      // The field has no `name`, so it is not submitted: `form` links it for `form.reset()`.
      form,
      type: 'text',
      role: 'spinbutton',
      value: displayText,
      'aria-invalid': ariaInvalid ?? (invalid || outOfRange || undefined),
      'aria-valuenow': value ?? undefined,
      'aria-valuemin': Number.isFinite(min) ? min : undefined,
      'aria-valuemax': Number.isFinite(max) ? max : undefined,
      'aria-valuetext': ariaValueText ?? formatted,
      onKeyDown: handleKeyDown,
      onFocus: handleFocus,
      onBlur: handleBlur,
    },
    hiddenInputProps: name
      ? {
          type: 'hidden',
          name,
          form,
          disabled: (disabled && focusable !== true) || undefined,
          value: value === null ? '' : String(value),
        }
      : null,
    value,
    increment: control.increment,
    decrement: control.decrement,
    canIncrement,
    canDecrement,
  };
};
