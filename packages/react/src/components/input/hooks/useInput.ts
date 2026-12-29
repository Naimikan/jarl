'use client';

import { type ChangeEvent, type MouseEvent, type Ref, useContext, useMemo } from 'react';

import { useFieldControl } from '@/components/field/hooks/useField';
import { type UseFocusableReturn, useFocusable } from '@/hooks/useFocusable';
import { composeRefs } from '@/utils/react/composeRefs';
import { NO_ACTIVATION } from '@/utils/react/noActivation';

import { InputGroupContext } from '../contexts/InputGroup.context';
import type { UseInputProps, UseInputReturn } from '../types/Input.types';

// As in `useButton`: a clickable card around it gets no click, as from the native attribute.
const stopClick = (event: MouseEvent) => event.stopPropagation();

/**
 * The behavior of `Input` with no markup and no styles. Spread the result on your `<input>` or
 * `<textarea>`.
 *
 * Inside an `InputGroup`, the element becomes the field the group focuses when a press lands on it. Inside a
 * `Field`, it takes its label, its description and its error.
 *
 * @example
 * const Comment = (props) => {
 *   const inputProps = useInput<HTMLTextAreaElement, typeof props>(props);
 *
 *   return <textarea className="comment" {...inputProps} />;
 * };
 *
 * @see https://naimikan.github.io/jarl/docs/components/input
 */
export const useInput = <
  E extends HTMLInputElement | HTMLTextAreaElement,
  P extends UseInputProps<E> = UseInputProps<E>,
>(
  props: P & UseInputProps<E>,
): UseInputReturn<E, P> => {
  const {
    disabled = false,
    focusable,
    invalid = false,
    readOnly = false,
    ref,
    onChange,
    onKeyDown,
    onValueChange,
    ...rest
  } = useFieldControl(props, true);
  const given = rest as Partial<UseFocusableReturn> & { 'aria-invalid'?: true };

  const group = useContext(InputGroupContext);
  const fieldRef = group?.fieldRef;

  const focusableProps = useFocusable('input', { disabled, focusable });
  const mergedRef = useMemo(
    () => composeRefs<E>(ref, fieldRef as Ref<E> | undefined),
    [ref, fieldRef],
  );

  // Kept even while disabled, so React does not warn about a controlled field without `onChange`.
  const handleChange = (event: ChangeEvent<E>) => {
    if (disabled) {
      return;
    }

    onChange?.(event);
    onValueChange?.(event.currentTarget.value, event);
  };

  return {
    ...focusableProps,
    ...rest,
    ...(disabled && { ...NO_ACTIVATION, onClick: stopClick }),
    'aria-invalid': given['aria-invalid'] ?? (invalid || undefined),
    'aria-disabled': focusableProps['aria-disabled'] ?? given['aria-disabled'],
    tabIndex: given.tabIndex ?? focusableProps.tabIndex,
    // A disabled field that stays focusable has no `disabled` attribute: `readOnly` keeps it from
    // being edited.
    readOnly: readOnly || (disabled && focusableProps.disabled !== true) || undefined,
    'data-disabled': disabled || undefined,
    'data-invalid': invalid || undefined,
    ref: mergedRef,
    onChange: handleChange,
    // Only when there is one: an `undefined` would undo the handler you put before the spread.
    ...(onKeyDown && !disabled ? { onKeyDown } : {}),
    // TypeScript cannot follow the handlers of a generic `P`.
  } as UseInputReturn<E, P>;
};
