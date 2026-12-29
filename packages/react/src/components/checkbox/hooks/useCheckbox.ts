'use client';

import {
  type ChangeEvent,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type SyntheticEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { useFieldControl } from '@/components/field/hooks/useField';
import { type UseFocusableReturn, useFocusable } from '@/hooks/useFocusable';
import { composeEventHandlers } from '@/utils/react/composeEventHandlers';
import { NO_ACTIVATION } from '@/utils/react/noActivation';

import type { UseCheckboxProps, UseCheckboxReturn } from '../types/Checkbox.types';

/**
 * The behavior of `Checkbox` with no markup and no styles. Spread the result on your element.
 *
 * Set `nativeInput: false` when the element is not an `<input type="checkbox">`: the hook then adds
 * the role, the checked state and the keyboard. It is not checked at runtime.
 *
 * Inside a `Field`, it takes its label, its description and its error.
 *
 * @example
 * const PlanCard = ({ children, ...props }) => {
 *   const checkboxProps = useCheckbox({ nativeInput: false, ...props });
 *
 *   return <div className="plan-card" {...checkboxProps}>{children}</div>;
 * };
 *
 * @see https://naimikan.github.io/jarl/docs/components/checkbox
 */
export const useCheckbox = <E extends HTMLElement, P extends UseCheckboxProps<E>>(
  props: P & UseCheckboxProps<E>,
): UseCheckboxReturn<E, P> => {
  const {
    nativeInput = true,
    checked,
    defaultChecked,
    disabled = false,
    focusable,
    indeterminate = false,
    invalid = false,
    ref,
    onCheckedChange,
    onClick,
    onKeyDown,
    onKeyUp,
    onBlur,
    onChange,
    ...rest
  } = useFieldControl(props, props.nativeInput !== false);
  const given = rest as Partial<UseFocusableReturn> & { 'aria-invalid'?: true; role?: string };

  const [uncontrolledChecked, setUncontrolledChecked] = useState(defaultChecked ?? false);
  const isControlled = checked !== undefined;
  const currentChecked = isControlled ? checked : uncontrolledChecked;

  const spacePressed = useRef(false);
  const elementRef = useRef<E | null>(null);
  const checkedBeforeClick = useRef(false);

  const focusableProps = useFocusable(nativeInput ? 'input' : 'div', { disabled, focusable });

  // `indeterminate` is a DOM property only, and the browser clears it on every click.
  useLayoutEffect(() => {
    const element = elementRef.current;

    if (nativeInput && element) {
      (element as unknown as HTMLInputElement).indeterminate = indeterminate;
    }
  });

  // What `form.reset()` goes back to, and React resets a form after its action. React only sets it on mount,
  // so the checkbox would no longer show its state (https://github.com/facebook/react/issues/31695).
  useLayoutEffect(() => {
    const element = elementRef.current;

    if (nativeInput && element && checked !== undefined) {
      (element as unknown as HTMLInputElement).defaultChecked = checked;
    }
  }, [nativeInput, checked]);

  const mergedRef = useCallback(
    (node: E | null) => {
      elementRef.current = node;

      const cleanup = typeof ref === 'function' ? ref(node) : undefined;

      if (ref && typeof ref === 'object') {
        ref.current = node;
      }

      return () => {
        elementRef.current = null;

        if (typeof cleanup === 'function') {
          cleanup();
        } else if (typeof ref === 'function') {
          ref(null);
        } else if (ref) {
          ref.current = null;
        }
      };
    },
    [ref],
  );

  const toggle = (event: SyntheticEvent<E>) => {
    const nextChecked = !currentChecked;

    if (!isControlled) {
      setUncontrolledChecked(nextChecked);
    }

    onCheckedChange?.(nextChecked, event);
  };

  const handleClick = (event: MouseEvent<E>) => {
    // The browser has already toggled a native input.
    checkedBeforeClick.current = !(event.currentTarget as unknown as HTMLInputElement).checked;

    // `disabled` + `focusable` leaves out the `disabled` attribute, so the browser would still toggle it.
    if (disabled) {
      event.preventDefault();
      // As in `useButton`: a clickable card around it gets no click, as from the native attribute.
      event.stopPropagation();

      return;
    }

    onClick?.(event);

    if (!(nativeInput || event.defaultPrevented)) {
      toggle(event);
    }
  };

  // Kept even while disabled, so React does not warn about a controlled input without `onChange`.
  const handleChange = (event: ChangeEvent<E>) => {
    const input = event.currentTarget as unknown as HTMLInputElement;

    // Nothing changed: the `onChange` of a form around it must not hear of it.
    if (disabled) {
      event.stopPropagation();
    }

    // React fires a checkbox's `onChange` from its click, even when a handler or a container cancelled it.
    if (event.nativeEvent.defaultPrevented) {
      // The browser goes back to this state after the event, but React does not see it, and would take
      // the next click for no change.
      input.checked = checkedBeforeClick.current;

      return;
    }

    if (disabled) {
      return;
    }

    onChange?.(event);
    onCheckedChange?.(input.checked, event);
    input.indeterminate = indeterminate;
  };

  const handleKeyDown = composeEventHandlers<KeyboardEvent<E>>(onKeyDown, (event) => {
    if (event.target === event.currentTarget && event.key === ' ') {
      event.preventDefault();
      spacePressed.current = true;
    }
  });

  const handleKeyUp = composeEventHandlers<KeyboardEvent<E>>(onKeyUp, (event) => {
    if (event.target !== event.currentTarget || event.key !== ' ') {
      return;
    }

    event.preventDefault();

    if (spacePressed.current) {
      spacePressed.current = false;
      event.currentTarget.click();
    }
  });

  const handleBlur = composeEventHandlers<FocusEvent<E>>(onBlur, () => {
    spacePressed.current = false;
  });

  // Space must not scroll the page, as on a disabled native checkbox.
  const handleDisabledKeyDown = (event: KeyboardEvent<E>) => {
    if (event.target === event.currentTarget && event.key === ' ') {
      event.preventDefault();
    }
  };

  const handleDisabledKeyUp = () => {
    spacePressed.current = false;
  };

  const tabIndex = given.tabIndex ?? focusableProps.tabIndex;

  // Chromium sends no `blur` when an element stops being focusable, and the press would never end.
  useEffect(() => {
    if (tabIndex === undefined) {
      spacePressed.current = false;
    }
  }, [tabIndex]);

  const nativeKeyboardHandlers = disabled
    ? { onKeyDown: undefined, onKeyUp: undefined }
    : { onKeyDown, onKeyUp };
  const keyboardHandlers = nativeInput
    ? nativeKeyboardHandlers
    : disabled
      ? { onKeyDown: handleDisabledKeyDown, onKeyUp: handleDisabledKeyUp }
      : { onKeyDown: handleKeyDown, onKeyUp: handleKeyUp };

  const ariaChecked = indeterminate ? ('mixed' as const) : currentChecked;
  const dataState = indeterminate
    ? ('indeterminate' as const)
    : currentChecked
      ? ('checked' as const)
      : ('unchecked' as const);

  return {
    ...focusableProps,
    ...rest,
    ...(disabled && NO_ACTIVATION),
    ...(!nativeInput && { role: given.role ?? ('checkbox' as const) }),
    'aria-invalid': given['aria-invalid'] ?? (invalid || undefined),
    'aria-disabled': focusableProps['aria-disabled'] ?? given['aria-disabled'],
    tabIndex,
    ...(nativeInput && {
      type: 'checkbox' as const,
      checked,
      defaultChecked,
      onChange: handleChange,
      // Nobody can check it, so it must not block the form. With the native attribute it never does.
      ...(disabled && focusable && { required: undefined }),
    }),
    'data-disabled': disabled || undefined,
    'data-invalid': invalid || undefined,
    // `indeterminate` has no HTML attribute: this one shows the mixed state before hydration.
    ...(nativeInput && { 'data-indeterminate': indeterminate || undefined }),
    ...(!nativeInput && { 'aria-checked': ariaChecked, 'data-state': dataState }),
    ref: mergedRef,
    onClick: handleClick,
    ...keyboardHandlers,
    onBlur: nativeInput ? onBlur : handleBlur,
    // TypeScript cannot follow the role of a generic `P`.
  } satisfies Omit<UseCheckboxReturn<E, UseCheckboxProps<E>>, 'role'> as UseCheckboxReturn<E, P>;
};
