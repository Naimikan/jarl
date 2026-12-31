import {
  type ChangeEvent,
  type ComponentPropsWithRef,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type Ref,
  type SyntheticEvent,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react';

import { useFieldControl } from '@/components/field/hooks/useField';
import { InputGroupContext } from '@/components/input/contexts/InputGroup.context';
import { useFocusable } from '@/hooks/useFocusable';
import { composeRefs } from '@/utils/react/composeRefs';
import { NO_ACTIVATION, stopEvent } from '@/utils/react/noActivation';

import type { NativeSelectProps } from '../types/NativeSelect.types';

const LIST_KEYS = new Set([
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'End',
  'Enter',
  'F4',
  'Home',
  'PageDown',
  'PageUp',
]);

/** Whether a key opens the list of a `<select>` or changes its value, and is not a shortcut of the browser. */
const changesValue = ({ altKey, ctrlKey, key, metaKey }: KeyboardEvent): boolean => {
  if (altKey) {
    // Alt with the other arrows goes back and forward.
    return key === 'ArrowDown' || key === 'ArrowUp';
  }

  if (ctrlKey || metaKey) {
    return LIST_KEYS.has(key) || key === ' ' || key.toLowerCase() === 'a';
  }

  // A letter chooses the first option that starts with it.
  return LIST_KEYS.has(key) || key.length === 1;
};

/**
 * The options that a `value` chooses, with no types too: React takes a number. With no match, the one React
 * chooses, as the browser does.
 */
const getWanted = ({ multiple, options }: HTMLSelectElement, value: unknown) => {
  const all = [...options];

  if (multiple) {
    const values = Array.isArray(value) ? value.map(String) : [];

    return all.filter((option) => values.includes(option.value));
  }

  const match =
    all.find((option) => option.value === String(value)) ?? all.find((option) => !option.disabled);

  return match ? [match] : [];
};

const getSelected = (select: HTMLSelectElement) =>
  [...select.options].filter((option) => option.selected);

const setSelected = (select: HTMLSelectElement, selected: HTMLOptionElement[]) => {
  for (const option of select.options) {
    const next = selected.includes(option);

    if (option.selected !== next) {
      option.selected = next;
    }
  }
};

/** The behavior of `NativeSelect`: the props of its `<select>`. */
export const useNativeSelect = <V extends string, M extends boolean>(
  props: NativeSelectProps<V, M>,
): ComponentPropsWithRef<'select'> => {
  const {
    disabled = false,
    focusable,
    invalid = false,
    ref,
    required,
    onChange,
    onFocus,
    onKeyDown,
    onMouseDown,
    onValueChange,
    ...rest
  } = useFieldControl(props, true);
  const { multiple, value } = rest;

  const elementRef = useRef<HTMLSelectElement>(null);
  const fieldRef = useContext(InputGroupContext)?.fieldRef;
  const mergedRef = useMemo(
    () => composeRefs(elementRef, ref, fieldRef as Ref<HTMLSelectElement> | undefined),
    [ref, fieldRef],
  );

  const focusableProps = useFocusable('select', { disabled, focusable });
  // No native attribute keeps the value of a `<select>` that takes the focus: `readonly` is not for it.
  const locked = disabled && focusableProps.disabled !== true;
  const lockedOptions = useRef<HTMLOptionElement[]>([]);

  // What `form.reset()` goes back to, and React resets a form after its action. React does not set it on a
  // controlled select, which would show its first option (https://github.com/facebook/react/issues/30580).
  // On every render, as React does with the value: the options may be others.
  useLayoutEffect(() => {
    const element = elementRef.current;

    // For React, `null` is a select that is not controlled.
    if (!element || value === undefined || value === null) {
      return;
    }

    const wanted = getWanted(element, value);

    for (const option of element.options) {
      const next = wanted.includes(option);

      if (option.defaultSelected !== next) {
        option.defaultSelected = next;
      }
    }

    // The attribute above can change what is chosen, and the reset of an action comes before this effect.
    setSelected(element, wanted);
  });

  // Also while its list is open: it can be disabled then, and the choice comes later.
  useLayoutEffect(() => {
    if (disabled && elementRef.current) {
      lockedOptions.current = getSelected(elementRef.current);
    }
  });

  // A reset of the form changes the value with no render: again before the user can change it.
  const lock = (event: FocusEvent<HTMLSelectElement> | MouseEvent<HTMLSelectElement>) => {
    lockedOptions.current = getSelected(event.currentTarget);
  };

  const handleFocus = (event: FocusEvent<HTMLSelectElement>) => {
    if (locked) {
      lock(event);
    }

    onFocus?.(event);
  };

  const handleLockedMouseDown = (event: MouseEvent<HTMLSelectElement>) => {
    lock(event);

    if (event.button === 0) {
      // It opens the list, or chooses an option of it. It also gives the focus.
      event.preventDefault();
      event.currentTarget.focus();
    }
  };

  const handleLockedKeyDown = (event: KeyboardEvent<HTMLSelectElement>) => {
    if (changesValue(event)) {
      event.preventDefault();
    }
  };

  // A way in that the handlers above do not cover, such as the picker of a phone. In both events of a choice:
  // the app can render between them, and the effect above would record it.
  const undoChoice = (event: SyntheticEvent<HTMLSelectElement>) => {
    setSelected(event.currentTarget, lockedOptions.current);
    event.stopPropagation();
  };

  // Kept even while disabled, so React does not warn about a controlled select without `onChange`.
  const handleChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const element = event.currentTarget;

    if (disabled) {
      undoChoice(event);

      return;
    }

    onChange?.(event);
    onValueChange?.(
      (multiple ? getSelected(element).map((option) => option.value) : element.value) as Parameters<
        typeof onValueChange
      >[0],
      event,
    );
  };

  return {
    ...focusableProps,
    ...rest,
    ...(disabled && { ...NO_ACTIVATION, onClick: stopEvent }),
    'aria-disabled': focusableProps['aria-disabled'] ?? rest['aria-disabled'],
    'aria-invalid': rest['aria-invalid'] ?? (invalid || undefined),
    disabled: focusableProps.disabled,
    // Nobody can choose, so it must not block the form. With the native attribute it never does.
    required: locked ? undefined : required,
    tabIndex: rest.tabIndex ?? focusableProps.tabIndex,
    ...{ 'data-disabled': disabled || undefined, 'data-invalid': invalid || undefined },
    ref: mergedRef,
    onChange: handleChange,
    onFocus: handleFocus,
    onInput: disabled ? undoChoice : rest.onInput,
    onKeyDown: locked ? handleLockedKeyDown : disabled ? undefined : onKeyDown,
    onMouseDown: locked ? handleLockedMouseDown : disabled ? undefined : onMouseDown,
  };
};
