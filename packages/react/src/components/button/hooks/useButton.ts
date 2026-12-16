import {
  type ElementType,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type TouchEvent,
  useCallback,
} from 'react';

import { useFocusable } from '../../../hooks/useFocusable';
import type { DEFAULT_TAG } from '../constants';
import type { ButtonProps } from '../types/Button.types';

const NATIVE_INTERACTIVE_TAGS = new Set(['button', 'input', 'select', 'textarea']);
const SEMANTIC_TAGS = new Set(['a', 'area']);

const isNativeInteractive = (elementTag: ElementType): boolean =>
  typeof elementTag === 'string' && NATIVE_INTERACTIVE_TAGS.has(elementTag.toLowerCase());

const hasSelfSemantics = (elementTag: ElementType): boolean =>
  typeof elementTag === 'string' && SEMANTIC_TAGS.has(elementTag.toLowerCase());

export const useButton = <T extends ElementType = typeof DEFAULT_TAG>(
  elementTag: T,
  {
    disabled,
    focusable,
    variant,
    color,
    onKeyDown: keyDownProp,
    onKeyUp: keyUpProp,
    onClick: onClickProp,
    onBlur: onBlurProp,
    ...props
  }: Omit<ButtonProps<T>, 'as' | 'className' | 'ref' | 'children'>,
) => {
  const focusableProps = useFocusable(elementTag, {
    disabled,
    focusable,
  });

  const clickHandler = useCallback(
    (event: MouseEvent<HTMLElement> | TouchEvent<HTMLElement>) => {
      if (!disabled) {
        onClickProp?.(event);
      }
    },
    [disabled, onClickProp],
  );

  const keyDownHandler = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      if (disabled) {
        return;
      }

      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        (event.currentTarget as HTMLElement).setAttribute('data-active', '');
      }

      keyDownProp?.(event);
    },
    [disabled, keyDownProp],
  );

  const keyUpHandler = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      if (disabled) {
        return;
      }

      if (event.key === 'Enter' || event.key === ' ') {
        (event.currentTarget as HTMLElement).removeAttribute('data-active');

        event.currentTarget.click();
      }

      keyUpProp?.(event);
    },
    [disabled, keyUpProp],
  );

  const blurHandler = useCallback(
    (event: FocusEvent<HTMLElement>) => {
      (event.currentTarget as HTMLElement).removeAttribute('data-active');
      onBlurProp?.(event);
    },
    [onBlurProp],
  );

  const commonButtonProps = {
    ...focusableProps,
    ...props,
  };

  return {
    ...(!(isNativeInteractive(elementTag) || hasSelfSemantics(elementTag)) && {
      role: 'button' as const,
    }),
    ...commonButtonProps,
    'data-disabled': disabled || undefined,
    'data-variant': variant,
    'data-color': color,
    onKeyDown: keyDownHandler,
    onKeyUp: keyUpHandler,
    onClick: clickHandler,
    onBlur: blurHandler,
  };
};
