'use client';

import { withClassName } from '@/utils/css/withClassName';
import type { JarlComponent } from '@/utils/types/types';

import { useButton } from '../hooks/useButton';
import type { ButtonProps } from '../types/Button.types';

/**
 * A headless, accessible `<button>`. It ships no styles: pair it with `@jarl-ui/theme` or your own CSS.
 *
 * - Always renders a `<button>` with the `jarl-button` class. For links, use the class on an `<a>`.
 * - `type` defaults to `"button"` so it never submits a form by accident.
 * - Exposes `data-disabled` for styling.
 *
 * @example
 * <Button onClick={save}>Save</Button>
 *
 * @example
 * // Disabled, but still reachable with the keyboard (e.g. while loading)
 * <Button disabled focusable>Saving...</Button>
 *
 * @see https://naimikan.github.io/jarl/docs/components/button
 */
export const Button: JarlComponent<ButtonProps> = ({ children, className, ref, ...props }) => {
  const buttonProps = useButton(props);

  return (
    <button className={withClassName('jarl-button', className)} ref={ref} {...buttonProps}>
      {children}
    </button>
  );
};

Button.displayName = 'Jarl.Button';
