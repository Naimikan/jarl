'use client';

import type { JarlComponent } from '@/utils/types/types';

import { InputNumberStepper } from './InputNumberStepper';
import type { InputNumberStepperProps } from '../types/InputNumber.types';

/**
 * A button that adds one `step` to the `InputNumber` of its `InputGroup`, with the
 * `jarl-input-number-increment` class. Holding it repeats the step. It is out of the tab order
 * (the arrow keys do the same) and disabled at `max`. Its label is "Increase" unless you pass
 * `aria-label`; without `children` it shows a chevron.
 *
 * @example
 * <InputGroup>
 *   <InputNumber aria-label="Quantity" />
 *   <InputGroupAddon>
 *     <InputNumberDecrement aria-label="Decrease quantity" />
 *     <InputNumberIncrement aria-label="Increase quantity" />
 *   </InputGroupAddon>
 * </InputGroup>
 *
 * @see https://naimikan.github.io/jarl/docs/components/input-number
 */
export const InputNumberIncrement: JarlComponent<InputNumberStepperProps> = (props) => (
  <InputNumberStepper {...props} direction="increment" part="InputNumberIncrement" />
);

InputNumberIncrement.displayName = 'Jarl.InputNumberIncrement';
