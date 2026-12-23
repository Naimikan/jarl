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
} from 'react';

import { InputGroupContext } from '@/components/input/contexts/InputGroup.context';
import { useInput } from '@/components/input/hooks/useInput';
import { useLatest } from '@/hooks/useLatest';
import { composeEventHandlers } from '@/utils/react/composeEventHandlers';
import { composeRefs } from '@/utils/react/composeRefs';

import { clamp } from '../helpers/clamp';
import { getPrecision } from '../helpers/getPrecision';
import { parseNumber } from '../helpers/parseNumber';
import { sanitizeNumber } from '../helpers/sanitizeNumber';
import type {
  InputNumberChangeReason,
  InputNumberControl,
  InputNumberProps,
  UseInputNumberReturn,
} from '../types/InputNumber.types';

const round = (value: number, precision: number) => Number(value.toFixed(precision));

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
    step = 1,
    largeStep = step * 10,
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
    'aria-valuetext': ariaValueText,
    ...rest
  } = props;

  const generatedId = useId();
  const id = idProp ?? generatedId;

  const isControlled = valueProp !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState<number | null>(defaultValue);
  const value = isControlled ? valueProp : uncontrolledValue;

  const [focused, setFocused] = useState(false);
  // What the user typed, until a step or a blur replaces it; `null` shows the value.
  const [editText, setEditText] = useState<string | null>(null);

  const elementRef = useRef<HTMLInputElement | null>(null);
  const mergedRef = useMemo(() => composeRefs(ref, elementRef), [ref]);

  const locked = disabled || readOnly;
  const precision = Math.max(getPrecision(step), getPrecision(Number.isFinite(min) ? min : 0));

  const formatKey = format ? JSON.stringify(format) : '';
  // biome-ignore lint/correctness/useExhaustiveDependencies: `formatKey` stands for `format`, often a new object each render.
  const formatter = useMemo(
    () => (format ? new Intl.NumberFormat(locale, format) : null),
    [formatKey, locale],
  );

  const plainText = (number: number | null) => {
    if (number === null) {
      return '';
    }

    const digits = Math.max(precision, getPrecision(number));

    // `toFixed` switches to exponential notation from 1e21 and throws past 100 digits.
    return Math.abs(number) >= 1e21 || digits > 100 ? String(number) : number.toFixed(digits);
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

  const stepBy = (amount: number, reason: InputNumberChangeReason, event?: Event) => {
    const next =
      value === null
        ? clamp(0, min, max)
        : clamp(
            round(value + amount, Math.max(precision, getPrecision(value), getPrecision(amount))),
            min,
            max,
          );

    setTo(next, reason, event);
  };

  const canIncrement = !locked && (value === null || value < max);
  const canDecrement = !locked && (value === null || value > min);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const text = sanitizeNumber(event.currentTarget.value);

    setEditText(text);
    onChange?.(event);
    commit(parseNumber(text), 'input', event.nativeEvent);
  };

  const handleFocus = (event: FocusEvent<HTMLInputElement>) => {
    onFocus?.(event);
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

    const parsed = parseNumber(text);

    commit(parsed === null ? null : clamp(parsed, min, max), 'blur', event.nativeEvent);
  };

  const handleKeyDown = composeEventHandlers<KeyboardEvent<HTMLInputElement>>(
    onKeyDown,
    (event) => {
      if (locked || event.nativeEvent.isComposing) {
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

  const fractionDigits = format?.maximumFractionDigits ?? format?.minimumFractionDigits ?? 0;
  const decimal =
    precision > 0 ||
    getPrecision(Number.isFinite(max) ? max : 0) > 0 ||
    fractionDigits > 0 ||
    format?.style === 'currency';

  const formatted = formatter && value !== null ? formatter.format(value) : undefined;
  const displayText = editText ?? (focused ? plainText(value) : (formatted ?? plainText(value)));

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
