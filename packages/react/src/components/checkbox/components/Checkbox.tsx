'use client';

import { withClassName } from '../../../utils/css/withClassName';
import { useCheckbox } from '../hooks/useCheckbox';
import type { CheckboxProps } from '../types/Checkbox.types';

/**
 * A headless, accessible `<input type="checkbox">`. It ships no styles: pair it with `@jarl/theme` or
 * your own CSS.
 *
 * - With `children`, renders `<label class="jarl-checkbox-label">` around the input and the label text.
 *   Without them, renders only the input (`jarl-checkbox`): label it yourself.
 * - `ref`, `className` and every other prop always go to the `<input>`.
 * - Adds `focusable`, `indeterminate`, `invalid` and `onCheckedChange` to the native input.
 * - Exposes `data-disabled` and `data-invalid` for styling; the checked and mixed states are the native
 *   `:checked` and `:indeterminate`.
 *
 * @example
 * <Checkbox name="terms">I accept the terms</Checkbox>
 *
 * @example
 * // A "select all" checkbox
 * <Checkbox checked={all} indeterminate={some && !all} onCheckedChange={selectAll}>
 *   All toppings
 * </Checkbox>
 *
 * @see https://naimikan.github.io/jarl/docs/components/checkbox
 */
export const Checkbox = ({ children, className, ref, ...props }: CheckboxProps) => {
  const checkboxProps = useCheckbox({ ...props, ref });

  const inputClassName = withClassName('jarl-checkbox', className);

  // Nothing to show as a label: render the input alone.
  if (children === undefined || children === null || children === false || children === '') {
    return <input className={inputClassName} {...checkboxProps} />;
  }

  return (
    <label className="jarl-checkbox-label">
      <input className={inputClassName} {...checkboxProps} />
      {children}
    </label>
  );
};

Checkbox.displayName = 'Jarl.Checkbox';
