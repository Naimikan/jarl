'use client';

import {
  type ChangeEvent,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type SyntheticEvent,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { useFocusable } from '../../../hooks/useFocusable';
import { composeEventHandlers } from '../../../utils/react/composeEventHandlers';
import type { UseCheckboxProps } from '../types/Checkbox.types';

/**
 * The behavior of `Checkbox` with no markup and no styles. Spread the result on your element.
 *
 * Tell it which element you render with `nativeInput`:
 * - `true` (default): a native `<input type="checkbox">`. The browser owns the checked state, the
 *   keyboard and the form data; the hook adds `type`, the disabled/focusable/invalid semantics and sets
 *   the `indeterminate` property.
 * - `false`: any other element (a card, a list row...). The hook adds `role="checkbox"`, `aria-checked`,
 *   `tabIndex`, `data-state`, keeps the checked state (controlled or not) and toggles it on click and on
 *   Space (on key up, like a native checkbox). It does not take part in forms.
 *
 * Returned props: `role`, `aria-checked` and `data-state` (non-native only), `type`, `checked`,
 * `defaultChecked` and `onChange` (native only), `tabIndex`, `aria-disabled`, `disabled`, `aria-invalid`,
 * `data-disabled`, `data-invalid`, `ref`, `onClick`, `onKeyDown`, `onKeyUp`, `onBlur`, plus every prop you
 * passed that the hook does not own.
 *
 * `nativeInput` is not checked at runtime: it must match the element you render.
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
) => {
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
    // Only a native input has a change event: it is dropped on other elements.
    onChange,
    ...rest
  } = props;

  // The state of a non-native checkbox. A native input keeps its own.
  const [uncontrolledChecked, setUncontrolledChecked] = useState(defaultChecked ?? false);
  const isControlled = checked !== undefined;
  const currentChecked = isControlled ? checked : uncontrolledChecked;

  // A non-native checkbox only toggles on Space key up when the key went down on that same element.
  const spacePressed = useRef(false);
  const elementRef = useRef<E | null>(null);
  // React derives a checkbox's `onChange` from its click and fires it even when the click was cancelled
  // (the browser reverts `checked` afterwards). This marks that click so the change is ignored.
  const clickCancelled = useRef(false);

  const focusableProps = useFocusable(nativeInput ? 'input' : 'div', { disabled, focusable });

  // `indeterminate` only exists as a DOM property. The browser clears it on every click, so it is set
  // again after each render: the prop is the source of truth.
  useLayoutEffect(() => {
    const element = elementRef.current;

    if (nativeInput && element instanceof HTMLInputElement) {
      element.indeterminate = indeterminate;
    }
  });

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
    // Covers `disabled` + `focusable` on a native input: without the `disabled` attribute, the browser
    // would still toggle it. Cancelling the click reverts that.
    if (disabled) {
      event.preventDefault();
      clickCancelled.current = true;

      return;
    }

    onClick?.(event);
    clickCancelled.current = event.defaultPrevented;

    if (!(nativeInput || event.defaultPrevented)) {
      toggle(event);
    }
  };

  // Kept even while disabled, so React does not warn about a controlled input without `onChange`.
  const handleChange = (event: ChangeEvent<E>) => {
    const cancelled = clickCancelled.current;

    clickCancelled.current = false;

    if (disabled || cancelled) {
      return;
    }

    onChange?.(event);

    if (event.currentTarget instanceof HTMLInputElement) {
      onCheckedChange?.(event.currentTarget.checked, event);
      // The browser has just cleared the mixed state. Until the next render, the prop still decides.
      event.currentTarget.indeterminate = indeterminate;
    }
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

  // While disabled the consumer's handlers do not run and nothing changes, but Space must not scroll
  // the page (as on a native checkbox).
  const handleDisabledKeyDown = (event: KeyboardEvent<E>) => {
    if (event.target === event.currentTarget && event.key === ' ') {
      event.preventDefault();
    }
  };

  const handleDisabledKeyUp = () => {
    spacePressed.current = false;
  };

  // A native input gets its keyboard behavior from the browser: only the consumer's handlers apply.
  const nativeKeyboardHandlers = disabled
    ? { onKeyDown: undefined, onKeyUp: undefined }
    : { onKeyDown, onKeyUp };
  const keyboardHandlers = nativeInput
    ? nativeKeyboardHandlers
    : disabled
      ? { onKeyDown: handleDisabledKeyDown, onKeyUp: handleDisabledKeyUp }
      : { onKeyDown: handleKeyDown, onKeyUp: handleKeyUp };

  const ariaChecked = indeterminate ? ('mixed' as const) : currentChecked;
  const dataState = indeterminate ? 'indeterminate' : currentChecked ? 'checked' : 'unchecked';

  return {
    ...(!nativeInput && { role: 'checkbox' as const, 'aria-checked': ariaChecked }),
    ...focusableProps,
    'aria-invalid': invalid || undefined,
    ...rest,
    ...(nativeInput && {
      type: 'checkbox' as const,
      checked,
      defaultChecked,
      onChange: handleChange,
    }),
    'data-disabled': disabled || undefined,
    'data-invalid': invalid || undefined,
    // `indeterminate` has no HTML attribute: this one shows the mixed state before hydration.
    ...(nativeInput && { 'data-indeterminate': indeterminate || undefined }),
    ...(!nativeInput && { 'data-state': dataState }),
    ref: mergedRef,
    onClick: handleClick,
    ...keyboardHandlers,
    onBlur: nativeInput ? onBlur : handleBlur,
  };
};
