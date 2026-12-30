'use client';

import {
  type ChangeEvent,
  type CompositionEvent,
  type FocusEvent,
  type KeyboardEvent,
  type SyntheticEvent,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { useFieldControl } from '@/components/field/hooks/useField';
import { InputGroupContext } from '@/components/input/contexts/InputGroup.context';
import { useInput } from '@/components/input/hooks/useInput';
import { useHydrated } from '@/hooks/useHydrated';
import { useLatest } from '@/hooks/useLatest';
import { getActiveElement } from '@/utils/dom/getActiveElement';
import { composeEventHandlers } from '@/utils/react/composeEventHandlers';
import { composeRefs } from '@/utils/react/composeRefs';

import { clamp } from '../helpers/clamp';
import { getNumberSymbols } from '../helpers/getNumberSymbols';
import { getPrecision } from '../helpers/getPrecision';
import { parseNumber } from '../helpers/parseNumber';
import { joinsNumbers, sanitizeNumber } from '../helpers/sanitizeNumber';
import type {
  InputNumberChangeReason,
  InputNumberControl,
  InputNumberProps,
  UseInputNumberReturn,
} from '../types/InputNumber.types';

const round = (value: number, precision: number) => Number(value.toFixed(Math.min(precision, 100)));

// How far the wheel turns for a step, in device pixels, and how long it stops before the next turn steps
// at once. A notch of a mouse is 100 pixels or so; a trackpad sends many small movements.
const WHEEL_STEP = 50;
const WHEEL_PAUSE = 200;

// A pattern that no text matches: the browser stops the form, with a message in the user's language.
const NEVER_MATCHES = '(?!)';

// Not in the types of the ES version the package targets.
interface RoundingOptions {
  roundingIncrement?: number | undefined;
  roundingMode?: string | undefined;
}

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
 * Inside a `Field`, it takes its label, its description and its error.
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
    keepOutOfRange = false,
    readOnly = false,
    name,
    form,
    id: idProp,
    ref,
    onChange,
    onKeyDown,
    onFocus,
    onBlur,
    onCompositionEnd,
    onInvalid,
    'aria-valuetext': ariaValueText,
    ...rest
  } = useFieldControl(props, true);

  const generatedId = useId();
  const id = idProp ?? generatedId;

  const step = stepProp > 0 ? stepProp : 1;
  const largeStep =
    largeStepProp !== undefined && largeStepProp > 0
      ? largeStepProp
      : // 0.07 * 10 is 0.7000000000000001.
        round(step * 10, getPrecision(step));

  const isControlled = valueProp !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState<number | null>(defaultValue);
  const rawValue = isControlled ? valueProp : uncontrolledValue;
  const value = rawValue !== null && Number.isFinite(rawValue) ? rawValue : null;

  const [focused, setFocused] = useState(false);
  // What the user typed, until a step or a blur replaces it; `null` shows the value.
  const [editText, setEditText] = useState<string | null>(null);
  // Whether the user left the text, pressed Enter or tried to send the form, since they last changed it.
  const [settled, setSettled] = useState(false);

  // The text of an input method that is still composing, shown as it is, and the one it started from.
  const [composition, setComposition] = useState<string | null>(null);
  const beforeCompositionRef = useRef<string | null>(null);

  // The number typed before the page hydrated, as the locale of the server reads it, and whether its text
  // still has something of the server's.
  const typedEarlyRef = useRef<{ edited: boolean; number: number | null } | null>(null);

  const requestedRef = useRef<{ value: number | null } | null>(null);
  const wheelRef = useRef({ distance: 0, time: Number.NEGATIVE_INFINITY });

  const elementRef = useRef<HTMLInputElement | null>(null);
  const mergedRef = useMemo(() => composeRefs(ref, elementRef), [ref]);

  const locked = disabled || readOnly;
  const finite = (limit: number) => (Number.isFinite(limit) ? limit : 0);
  const precision = Math.max(
    getPrecision(step),
    getPrecision(finite(min)),
    getPrecision(finite(max)),
  );

  const hydrated = useHydrated();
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
    const parsed = parseNumber(sanitizeNumber(text, symbols), symbols);

    return parsed === null ? null : fromEdited(parsed);
  };

  const formatted = formatter && value !== null ? formatter.format(value) : undefined;
  // The typed text, while it still reads as the value: a parent that rejects it, or a value
  // changed from outside, shows the value instead.
  const typed = editText !== null && Object.is(readText(editText), value) ? editText : null;
  const invalidText = typed !== null && typed.trim() !== '' && value === null;
  const outOfRange = value !== null && (value < min || value > max);
  // More digits only move a number away from 0: with the limits 18 and 99, `2` may be on its way to 25, and 250 is
  // lost. Only the sign and the farther limit count: `50` waits with 100 and 200 too. `-0` is 0.
  const unfinished =
    typed !== null && value !== null && (value === 0 || (value < 0 ? value >= min : value <= max));
  const displayText =
    composition ?? typed ?? (focused ? plainText(value) : (formatted ?? plainText(value)));

  // A text that a value from outside replaced must not come back when the value is emptied.
  if (settled && editText !== null && typed === null) {
    setEditText(null);
  }

  /** The value, or the one a change asked for earlier in the same event, before React renders it. */
  const getLatestValue = () => (requestedRef.current ? requestedRef.current.value : value);

  const commit = (next: number | null, reason: InputNumberChangeReason, event?: Event) => {
    if (Object.is(next, getLatestValue())) {
      return;
    }

    requestedRef.current = { value: next };
    // Only for this event: a parent may reject it.
    queueMicrotask(() => {
      requestedRef.current = null;
    });

    if (!isControlled) {
      setUncontrolledValue(next);
    }

    onValueChange?.(next, { reason, event });
  };

  const endComposition = () => {
    beforeCompositionRef.current = null;
    setComposition(null);
  };

  const setTo = (next: number | null, reason: InputNumberChangeReason, event?: Event) => {
    if (locked) {
      return;
    }

    setEditText(null);
    endComposition();
    commit(next, reason, event);
  };

  /**
   * Rounds a typed number to the decimals the format shows, so the form gets what the user sees. Not
   * with a format that shortens the number (`1.2K`), and never below the precision of `step`.
   */
  const roundToFormat = (number: number) => {
    if (!formatter) {
      return number;
    }

    const {
      maximumFractionDigits = 0,
      maximumSignificantDigits,
      notation,
      roundingIncrement,
      roundingMode,
    } = formatter.resolvedOptions() as Intl.ResolvedNumberFormatOptions & RoundingOptions;

    if (notation !== 'standard' || maximumSignificantDigits !== undefined) {
      return number;
    }

    const formatDigits = maximumFractionDigits + (percent ? 2 : 0);
    const digits = Math.min(Math.max(precision, formatDigits), 100);
    const options: Intl.NumberFormatOptions & RoundingOptions = {
      useGrouping: false,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
      roundingMode,
      // It counts in the last decimal of the format.
      roundingIncrement: digits === formatDigits ? roundingIncrement : undefined,
    };

    // `Intl` rounds as the format does: `toFixed` turns 1.005 into 1.00. `|| 0` avoids -0.
    return Number(new Intl.NumberFormat('en-US', options).format(number)) || 0;
  };

  /**
   * One `step` up or down moves to the next value of the grid `min + n * step`, as
   * `<input type="number">` does: from 3, with `min` 0 and `step` 2, up is 4. A `largeStep` adds
   * as is.
   */
  const stepBy = (amount: number, reason: InputNumberChangeReason, event?: Event) => {
    const current = getLatestValue();

    if (current === null) {
      setTo(clamp(0, min, max), reason, event);

      return;
    }

    const digits = Math.max(precision, getPrecision(current), getPrecision(amount));
    let next = current + amount;

    if (Math.abs(amount) === step) {
      const base = finite(min);
      const steps = (current - base) / step;
      const nearest = Math.round(steps);
      // The noise of the subtraction and the division grows with the numbers: from about 100,000 with
      // two decimals it is above any fixed tolerance.
      const noise = ((Math.abs(current) + Math.abs(base)) / step) * Number.EPSILON * 2;
      const aligned = Math.abs(steps - nearest) < Math.max(1e-9, noise);
      const target = aligned
        ? nearest + Math.sign(amount)
        : amount > 0
          ? Math.ceil(steps)
          : Math.floor(steps);

      next = base + target * step;
    }

    next = round(next, digits);

    // Page Up and Page Down keep the decimals of the number they start from, which may be too many.
    setTo(clamp(typed === null ? next : roundToFormat(next), min, max), reason, event);
  };

  const canIncrement = !locked && (value === null || value < max);
  const canDecrement = !locked && (value === null || value > min);

  /** Reads what the user typed in the field, and drops there what a number cannot hold. */
  const readField = (element: HTMLInputElement, event?: Event) => {
    const raw = element.value;
    const caret = element.selectionStart ?? raw.length;
    const before = beforeCompositionRef.current ?? displayText;

    setSettled(false);

    // Changing the text while an input method composes it would break the composition.
    if ((event as InputEvent | undefined)?.isComposing) {
      beforeCompositionRef.current = before;
      setComposition(raw);

      if (!joinsNumbers(raw, symbols)) {
        setEditText(raw);
        commit(readText(raw), 'input', event);
      }

      return;
    }

    endComposition();

    const rejected = joinsNumbers(raw, symbols);
    const text = rejected ? before : sanitizeNumber(raw, symbols);

    setEditText(text);

    // Here: when React does it, the caret jumps to the end.
    if (text !== raw) {
      const position = rejected
        ? Math.max(0, caret - (raw.length - text.length))
        : sanitizeNumber(raw.slice(0, caret), symbols).length;

      element.value = text;
      element.setSelectionRange(position, position);
    }

    commit(readText(text), 'input', event);
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange?.(event);
    readField(event.currentTarget, event.nativeEvent);
  };

  const handleCompositionEnd = (event: CompositionEvent<HTMLInputElement>) => {
    onCompositionEnd?.(event);

    if (beforeCompositionRef.current !== null) {
      readField(event.currentTarget, event.nativeEvent);
    }
  };

  const startEditing = (element: HTMLInputElement) => {
    const text = invalidText ? typed : plainText(value);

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

  const handleFocus = (event: FocusEvent<HTMLInputElement>) => {
    onFocus?.(event);
    startEditing(event.currentTarget);
  };

  /**
   * The user is done typing: the text gives way to the value, within the limits unless `keepOutOfRange`.
   * One that is not a number stays, for the user to correct.
   */
  const settle = (reason: InputNumberChangeReason, event?: Event) => {
    const empty = getLatestValue() === null;

    setSettled(true);
    // The text of the last render may be the one before a change in this same event.
    setEditText((text) => {
      // Sanitized: the focus may leave while an input method still composes it.
      const kept = sanitizeNumber(text ?? '', symbols);

      return empty && kept.trim() !== '' && readText(kept) === null ? kept : null;
    });
    endComposition();

    // Not `editText`, which the field no longer shows when the parent rejected it or set a value.
    // A field disabled or made read-only after the typing is corrected too.
    if (typed === null) {
      return;
    }

    // The focus may leave in the event that changed the value, from `onValueChange`: the text is then
    // the one of before.
    const parsed = requestedRef.current ? requestedRef.current.value : readText(typed);

    const rounded = parsed === null ? null : roundToFormat(parsed);
    // Not one that only the rounding takes out of the limits: the user could not correct it.
    const kept = keepOutOfRange && parsed !== null && (parsed < min || parsed > max);

    commit(rounded === null || kept ? rounded : clamp(rounded, min, max), reason, event);
  };

  const handleBlur = (event: FocusEvent<HTMLInputElement>) => {
    onBlur?.(event);
    setFocused(false);
    settle('blur', event.nativeEvent);
  };

  // The form can be sent with the focus still in the field: by a shortcut of the page, for example.
  const handleInvalid = (event: SyntheticEvent<HTMLInputElement>) => {
    onInvalid?.(event);

    if (typed !== null && !settled) {
      setSettled(true);
    }
  };

  const handleKeyDown = composeEventHandlers<KeyboardEvent<HTMLInputElement>>(
    disabled ? undefined : onKeyDown,
    (event) => {
      // Enter submits the form right after, with the focus still in the field.
      // The one that confirms an input method does not: Safari only marks it with this `keyCode`.
      if (
        event.key === 'Enter' &&
        !event.nativeEvent.isComposing &&
        event.nativeEvent.keyCode !== 229
      ) {
        settle('keyboard', event.nativeEvent);

        return;
      }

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
    leave: () => {
      settle('blur');
      // The consumer heard no `blur` to show its error: a text that is not a number waits for `onInvalid`.
      setSettled(false);
    },
    reset: (event: Event) => {
      // React resets the form after each action too, and the user may be typing by then.
      if (isControlled && value !== null) {
        return;
      }

      setEditText(null);
      endComposition();

      if (!isControlled) {
        commit(defaultValue, 'reset', event);
      }
    },
    wheel: (event: WheelEvent) => {
      // Ctrl with the wheel, or a pinch on a trackpad, zooms the page.
      if (locked || event.ctrlKey || event.deltaY === 0) {
        return;
      }

      event.preventDefault();

      const wheel = wheelRef.current;
      const { deltaMode, deltaY, timeStamp } = event;
      const distance =
        Math.sign(deltaY) === Math.sign(wheel.distance) ? wheel.distance + deltaY : deltaY;
      const paused = timeStamp - wheel.time > WHEEL_PAUSE;
      // With the page zoomed, the same turn is fewer CSS pixels.
      const enough = WHEEL_STEP / (window.devicePixelRatio || 1);

      wheel.time = timeStamp;

      // In lines or pages (`deltaMode`), only a mouse sends it: once per notch.
      if (paused || deltaMode !== 0 || Math.abs(distance) >= enough) {
        wheel.distance = 0;
        stepBy(deltaY < 0 ? step : -step, 'wheel', event);
      } else {
        wheel.distance = distance;
      }
    },
  });

  // What was typed before the page hydrated, with no event for React either: it stays in the field, as it is,
  // until the render with the browser's locale reads it.
  // biome-ignore lint/correctness/useExhaustiveDependencies: only once, on mount.
  useLayoutEffect(() => {
    const element = elementRef.current;

    if (hydrated || locked || !element || element.value === displayText) {
      return;
    }

    const text = element.value;
    const edited = [...text].some((char) => /\D/.test(char) && displayText.includes(char));

    // `1.2K` does not read as its number, and neither would a text made from it.
    if (!edited || Object.is(readText(displayText), value)) {
      typedEarlyRef.current = { edited, number: readText(text) };
      setComposition(text);
    }
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: only once, when it hydrates.
  useLayoutEffect(() => {
    const element = elementRef.current;
    const early = typedEarlyRef.current;

    if (!(hydrated && early && element)) {
      return;
    }

    typedEarlyRef.current = null;

    // `2.505` may be the server's `2.50` with one more digit: in `es`, that text is another number.
    if (early.edited && !Object.is(readText(element.value), early.number)) {
      endComposition();

      return;
    }

    beforeCompositionRef.current = plainText(value);
    readField(element);

    if (getActiveElement(element.ownerDocument) !== element) {
      // After the render of the typed number, as when the user leaves: a parent may compare the two.
      queueMicrotask(() => actions.current.leave());
    }
  }, [hydrated]);

  // The focus may have come before the page hydrated too.
  // biome-ignore lint/correctness/useExhaustiveDependencies: only once, on mount.
  useEffect(() => {
    const element = elementRef.current;

    if (!element || getActiveElement(element.ownerDocument) !== element) {
      return;
    }

    if (typedEarlyRef.current) {
      setFocused(true);
    } else {
      startEditing(element);
    }
  }, []);

  // The wheel listener must not be passive to keep the page from scrolling, and React's is.
  useEffect(() => {
    const element = elementRef.current;

    if (!(element && enableWheelChange)) {
      return;
    }

    const handleWheel = (event: WheelEvent) => {
      if ((element.getRootNode() as Document | ShadowRoot).activeElement === element) {
        actions.current.wheel(event);
      }
    };

    element.addEventListener('wheel', handleWheel, { passive: false });

    return () => element.removeEventListener('wheel', handleWheel);
  }, [enableWheelChange]);

  // The visible field has no `name`, so the browser cannot reset it: follow the form's reset.
  useEffect(() => {
    const element = elementRef.current;

    if (!element) {
      return;
    }

    // Not the form: one named in `form` can be mounted later, or again. Nor any other root, which may be a
    // container that is not in the page yet. A reset does not leave a shadow root.
    const root = element.getRootNode();
    const target = 'host' in root ? root : element.ownerDocument;

    // After the event, so a consumer's `onReset` that calls `preventDefault()` keeps the value. A microtask
    // is too early: with a real press they run between two listeners, and React's is further up. Never
    // cleared: the browser has reset the form, even if another reset or the cleanup of an <Activity> follows.
    const handleReset = (event: Event) => {
      if (event.target !== element.form) {
        return;
      }

      setTimeout(() => {
        if (!event.defaultPrevented) {
          actions.current.reset(event);
        }
      });
    };

    // Capture: a handler on the form may stop the event.
    target.addEventListener('reset', handleReset, true);

    return () => target.removeEventListener('reset', handleReset, true);
  }, []);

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
    invalid: invalid || (outOfRange && (settled || !unfinished)) || (invalidText && settled),
    readOnly,
    ref: mergedRef,
    onChange: handleChange,
  });

  const formatDigits = formatter?.resolvedOptions().maximumFractionDigits ?? 0;
  const decimal = editPrecision > 0 || formatDigits > 0;

  return {
    inputProps: {
      ...fieldProps,
      autoComplete: rest.autoComplete ?? 'off',
      inputMode: rest.inputMode ?? (decimal ? 'decimal' : 'numeric'),
      spellCheck: rest.spellCheck ?? false,
      ...((invalidText || (keepOutOfRange && outOfRange)) && {
        pattern: NEVER_MATCHES,
        // Without the attribute, Chromium exposes the field as invalid, from `pattern`, while the user types.
        'aria-invalid': fieldProps['aria-invalid'] ?? false,
      }),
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
      onCompositionEnd: handleCompositionEnd,
      onKeyDown: handleKeyDown,
      onFocus: handleFocus,
      onBlur: handleBlur,
      onInvalid: handleInvalid,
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
