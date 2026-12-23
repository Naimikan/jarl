'use client';

import {
  type ChangeEvent,
  type FocusEvent,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';

import { useControlledField } from '@/hooks/useControlledField';
import { isDefined } from '@/utils/assert/isDefined';
import { isDefinedAndNotNull } from '@/utils/assert/isDefinedAndNotNull';
import { withClassName } from '@/utils/css/withClassName';
import type { JarlComponent } from '@/utils/types/types';

import { getPrecisionByNumber } from '../helpers/getPrecisionByNumber';
import { getValidatedValue } from '../helpers/getValidatedValue';
import { isIncompleteNumericValue } from '../helpers/isIncompleteNumericValue';
import { sanitizeInputValue } from '../helpers/sanitizeNumericValue';
import { useInput } from '../hooks/useInput';
import { InputGroup } from './InputGroup';
import { InputNumberSuffix } from './InputNumberSuffix';
import type { InputNumberProps } from '../types/InputNumber.types';

export const InputNumber: JarlComponent<InputNumberProps> = ({
  inputMode = 'numeric',
  min = Number.MIN_SAFE_INTEGER,
  max = Number.MAX_SAFE_INTEGER,
  autoComplete = 'off',
  spellCheck = 'true',
  disabled,
  step = 1,
  value,
  defaultValue,
  enableWheelChange = false,
  id,
  name,
  hideStepper = false,
  invalid,
  readOnly,
  displayFormatter,
  ref,
  renderPrefix,
  renderSuffix,
  className,
  containerClassName,
  inputClassName,
  focusable,
  onBlur,
  onFocus,
  onChange,
  onKeyDown,
  ...otherProps
}) => {
  const defaultId = useId();
  const inputId = id || defaultId;

  const inputRef = useRef<HTMLInputElement | null>(null);

  const [isFocused, setIsFocused] = useState(false);

  const { isControlledField, fieldValue, setFieldValue } = useControlledField<
    typeof value | undefined
  >({
    value,
    defaultValue,
    initialitator: () => {
      if (isDefinedAndNotNull(defaultValue)) {
        return defaultValue;
      }

      if (isDefinedAndNotNull(value)) {
        return value;
      }

      return undefined;
    },
  });

  const precisionToUse = useMemo(() => {
    const precisionByStep = getPrecisionByNumber(step);
    const precisionByFieldValue = getPrecisionByNumber(fieldValue ?? 0);

    return Math.max(precisionByStep, precisionByFieldValue);
  }, [fieldValue, step]);

  const [inputDisplayValue, setInputDisplayValue] = useState<string | undefined>(() => {
    return isDefinedAndNotNull(fieldValue) ? fieldValue.toFixed(precisionToUse) : '';
  });

  const increase = useCallback(
    (forceMax = false) => {
      if (!disabled) {
        let newValue: number;

        if (forceMax) {
          newValue = max;
        } else {
          newValue = parseFloat(((fieldValue ?? 0) + step).toFixed(precisionToUse));

          if (isDefinedAndNotNull(max) && newValue > max) {
            newValue = max;
          } else if (isDefinedAndNotNull(min) && newValue < min) {
            newValue = min;
          }
        }

        if (newValue !== fieldValue) {
          if (!isControlledField) {
            setFieldValue(newValue);
          }

          setInputDisplayValue(newValue.toFixed(precisionToUse));

          onChange?.({ value: newValue, name });
        }
      }
    },
    [
      fieldValue,
      isControlledField,
      precisionToUse,
      name,
      disabled,
      min,
      max,
      step,
      setFieldValue,
      onChange,
    ],
  );

  const decrease = useCallback(
    (forceMin = false) => {
      if (!disabled) {
        let newValue: number;

        if (forceMin) {
          newValue = min;
        } else {
          newValue = parseFloat(((fieldValue ?? 0) - step).toFixed(precisionToUse));

          if (isDefinedAndNotNull(max) && newValue > max) {
            newValue = max;
          } else if (isDefinedAndNotNull(min) && newValue < min) {
            newValue = min;
          }
        }

        if (newValue !== fieldValue) {
          if (!isControlledField) {
            setFieldValue(newValue);
          }

          setInputDisplayValue(newValue.toFixed(precisionToUse));

          onChange?.({ value: newValue, name });
        }
      }
    },
    [
      fieldValue,
      precisionToUse,
      isControlledField,
      name,
      disabled,
      min,
      max,
      step,
      setFieldValue,
      onChange,
    ],
  );

  const handleChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const { value } = event.target;
      const sanitizedValue = sanitizeInputValue(value);

      setInputDisplayValue(sanitizedValue);

      if (isIncompleteNumericValue(sanitizedValue) || sanitizedValue === '') {
        if (!isControlledField) {
          setFieldValue(undefined);
        }

        onChange?.({ value: undefined, name });

        return;
      }

      const newValue = parseFloat(sanitizedValue);

      if (!Number.isNaN(newValue)) {
        if (!isControlledField) {
          setFieldValue(newValue);
        }

        onChange?.({ value: newValue, name });
      }
    },
    [isControlledField, name, setFieldValue, onChange],
  );

  const handleFocus = useCallback(
    (event: FocusEvent<HTMLInputElement>) => {
      onFocus?.(event);

      setIsFocused(true);
    },
    [onFocus],
  );

  const handleBlur = useCallback(
    (event: FocusEvent<HTMLInputElement>) => {
      onBlur?.(event);

      setIsFocused(false);

      const sanitizedValue = sanitizeInputValue(event.target.value);

      if (isIncompleteNumericValue(sanitizedValue) || sanitizedValue === '') {
        if (!isControlledField) {
          setFieldValue(undefined);
        }

        onChange?.({ value: undefined, name });
      } else {
        const currentInputValue = parseFloat(sanitizedValue);
        const validatedValue = getValidatedValue({ value: currentInputValue, min, max });

        if (fieldValue !== validatedValue) {
          if (!isControlledField) {
            setFieldValue(validatedValue);
          }

          if (isDefined(validatedValue)) {
            setInputDisplayValue(validatedValue.toFixed(precisionToUse));
          }

          onChange?.({ value: validatedValue, name });
        } else if (isDefined(validatedValue)) {
          setInputDisplayValue(validatedValue.toFixed(precisionToUse));
        }
      }
    },
    [
      isControlledField,
      fieldValue,
      precisionToUse,
      min,
      max,
      name,
      setFieldValue,
      onBlur,
      onChange,
    ],
  );

  const handleKeydown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      const isUpArrowPressed = event.key === 'ArrowUp';
      const isDownArrowPressed = event.key === 'ArrowDown';
      const isHomePressed = event.key === 'Home';
      const isEndPressed = event.key === 'End';

      if (isUpArrowPressed || isDownArrowPressed || isHomePressed || isEndPressed) {
        event.preventDefault();

        if (isUpArrowPressed) {
          increase();
        }

        if (isDownArrowPressed) {
          decrease();
        }

        if (isHomePressed && isDefinedAndNotNull(min)) {
          decrease(true);
        }

        if (isEndPressed && isDefinedAndNotNull(max)) {
          increase(true);
        }
      }

      onKeyDown?.(event);
    },
    [increase, decrease, onKeyDown, min, max],
  );

  const handleWheel = useCallback(
    (event: WheelEvent) => {
      if (!enableWheelChange || disabled || !isFocused) {
        return;
      }

      event.preventDefault();

      if (event.deltaY < 0) {
        increase();
      } else {
        decrease();
      }
    },
    [enableWheelChange, isFocused, disabled, increase, decrease],
  );

  const renderPrefixToUse = useMemo(() => {
    if (isDefinedAndNotNull(renderPrefix)) {
      return () =>
        renderPrefix({
          disabled,
          readOnly,
          invalid,
          min,
          max,
          inputId,
          increase,
          decrease,
        });
    }

    return () => null;
  }, [disabled, readOnly, min, max, inputId, invalid, renderPrefix, increase, decrease]);

  const renderSuffixToUse = useMemo(() => {
    if (isDefinedAndNotNull(renderSuffix)) {
      return () =>
        renderSuffix({
          disabled,
          readOnly,
          invalid,
          min,
          max,
          inputId,
          increase,
          decrease,
        });
    }

    if (hideStepper || readOnly || disabled) {
      return () => null;
    }

    return () => (
      <InputNumberSuffix
        currentValue={fieldValue}
        decrease={decrease}
        increase={increase}
        inputId={inputId}
        max={max}
        min={min}
      />
    );
  }, [
    hideStepper,
    disabled,
    readOnly,
    fieldValue,
    min,
    max,
    inputId,
    invalid,
    renderSuffix,
    increase,
    decrease,
  ]);

  useEffect(() => {
    if (isFocused) {
      return;
    }

    setInputDisplayValue(isDefinedAndNotNull(fieldValue) ? fieldValue.toFixed(precisionToUse) : '');
  }, [fieldValue, precisionToUse, isFocused]);

  useEffect(() => {
    const inputElement = inputRef.current;

    if (!(inputElement && enableWheelChange)) {
      return;
    }

    inputElement.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      inputElement.removeEventListener('wheel', handleWheel);
    };
  }, [enableWheelChange, handleWheel]);

  useImperativeHandle<HTMLInputElement | null, HTMLInputElement | null>(
    ref,
    () => inputRef.current,
  );

  const inputProps = useInput<HTMLInputElement>({
    ...otherProps,
    disabled,
    focusable,
    invalid,
    readOnly,
    ref: inputRef,
    onChange: handleChange,
  });

  return (
    <InputGroup className={withClassName('jarl-input-number', containerClassName)}>
      {renderPrefixToUse()}
      <input
        aria-valuemax={max !== Number.MAX_SAFE_INTEGER ? max : undefined}
        aria-valuemin={min !== Number.MIN_SAFE_INTEGER ? min : undefined}
        aria-valuenow={fieldValue}
        aria-valuetext={
          fieldValue !== undefined
            ? !isFocused && displayFormatter && fieldValue !== undefined
              ? displayFormatter.format(fieldValue)
              : inputDisplayValue
            : undefined
        }
        autoComplete={autoComplete}
        className={withClassName(withClassName('jarl-input', inputClassName), className)}
        id={inputId}
        inputMode={inputMode}
        name={name}
        onBlur={handleBlur}
        onFocus={handleFocus}
        onKeyDown={handleKeydown}
        role="spinbutton"
        spellCheck={spellCheck}
        type="text"
        value={
          !isFocused && displayFormatter && fieldValue !== undefined
            ? displayFormatter.format(fieldValue)
            : inputDisplayValue
        }
        {...inputProps}
      />
      {renderSuffixToUse()}
    </InputGroup>
  );
};

InputNumber.displayName = 'Jarl.InputNumber';
