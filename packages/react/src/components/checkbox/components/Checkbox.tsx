'use client';

import { withClassName } from '@/utils/css/withClassName';
import { withLabel } from '@/utils/react/withLabel';
import type { JarlComponent } from '@/utils/types/types';

import { useCheckbox } from '../hooks/useCheckbox';
import type { CheckboxProps } from '../types/Checkbox.types';

/**
 * A headless, accessible `<input type="checkbox">`. With `children`, it is wrapped in a
 * `<label class="jarl-checkbox-label">`, next to a `<span>` with them; every other prop goes to the
 * `<input>`.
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
export const Checkbox: JarlComponent<CheckboxProps> = ({ children, className, ref, ...props }) => {
  const checkboxProps = useCheckbox({ ...props, ref });

  return withLabel(
    <input className={withClassName('jarl-checkbox', className)} {...checkboxProps} />,
    children,
    'jarl-checkbox-label',
  );
};

Checkbox.displayName = 'Jarl.Checkbox';
