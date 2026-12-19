import type { ElementType } from 'react';

export interface UseFocusableOtherParams {
  disabled?: boolean;
  focusable?: boolean;
}

export interface UseFocusableReturn {
  'aria-disabled': boolean | undefined;
  disabled: boolean | undefined;
  tabIndex: number | undefined;
}

// Built once, not on every render.
const NATIVE_TABBABLE = new Set(['button', 'input', 'select', 'textarea']);
const SUPPORTS_DISABLED = new Set([...NATIVE_TABBABLE, 'fieldset', 'optgroup', 'option']);

export const useFocusable = (
  elementTag: ElementType,
  { disabled = false, focusable }: UseFocusableOtherParams = {},
): UseFocusableReturn => {
  const tag = elementTag.toString().toLowerCase();
  const nativeTabbable = NATIVE_TABBABLE.has(tag);
  const supportsDisabled = SUPPORTS_DISABLED.has(tag);

  const isCompletelyDisabled = disabled && focusable !== true;

  let tabIndex: number | undefined;

  if (isCompletelyDisabled) {
    // Native tabbable elements leave the tab order through `disabled`; the others have no tabIndex.
    tabIndex = undefined;
  } else if (focusable === false) {
    tabIndex = -1;
  } else if (focusable === true) {
    if (nativeTabbable) {
      tabIndex = undefined;
    } else {
      tabIndex = 0;
    }
  } else if (nativeTabbable) {
    tabIndex = undefined;
  } else {
    tabIndex = 0;
  }

  return {
    tabIndex,
    disabled: supportsDisabled ? isCompletelyDisabled : undefined,
    'aria-disabled': supportsDisabled
      ? disabled && !isCompletelyDisabled
        ? true
        : undefined
      : disabled || undefined,
  };
};
