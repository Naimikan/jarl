'use client';

import { withClassName } from '@/utils/css/withClassName';
import type { JarlComponent } from '@/utils/types/types';

import { useInputNumber } from '../hooks/useInputNumber';
import type { InputNumberProps } from '../types/InputNumber.types';

/**
 * A number field: a text `<input>` with the WAI-ARIA spinbutton pattern. The arrow keys change the
 * value by `step`, Page Up and Page Down by `largeStep`, and Home and End jump to `min` and `max`.
 *
 * With `name`, a hidden input submits the plain number. Put it in an `InputGroup` to add stepper
 * buttons (`InputNumberIncrement`, `InputNumberDecrement`) or a unit.
 *
 * @example
 * <label htmlFor="guests">Guests</label>
 * <InputNumber id="guests" min={1} max={12} defaultValue={2} name="guests" />
 *
 * @see https://naimikan.github.io/jarl/docs/components/input-number
 */
export const InputNumber: JarlComponent<InputNumberProps> = ({ className, ...props }) => {
  const { inputProps, hiddenInputProps } = useInputNumber(props);

  return (
    <>
      <input className={withClassName('jarl-input jarl-input-number', className)} {...inputProps} />
      {hiddenInputProps && <input {...hiddenInputProps} />}
    </>
  );
};

InputNumber.displayName = 'Jarl.InputNumber';
