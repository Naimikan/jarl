'use client';

import { withClassName } from '@/utils/css/withClassName';
import type { JarlComponent } from '@/utils/types/types';

import { useInput } from '../hooks/useInput';
import type { InputProps } from '../types/Input.types';

/**
 * A headless, accessible text `<input>`. Every prop goes to the `<input>`, so a `<label htmlFor>`,
 * `ref`, `name` and the browser's validation work as on a native field.
 *
 * @example
 * <label htmlFor="email">Email</label>
 * <Input id="email" type="email" name="email" autoComplete="email" />
 *
 * @example
 * // Controlled
 * <Input aria-label="Name" value={name} onValueChange={setName} />
 *
 * @see https://naimikan.github.io/jarl/docs/components/input
 */
export const Input: JarlComponent<InputProps> = ({ className, type = 'text', ...props }) => {
  const inputProps = useInput<HTMLInputElement, typeof props>(props);

  return <input className={withClassName('jarl-input', className)} type={type} {...inputProps} />;
};

Input.displayName = 'Jarl.Input';
