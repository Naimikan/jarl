import { withClassName } from '@/utils/css/withClassName';
import type { JarlComponent } from '@/utils/types/types';

import type { InputGroupAddonProps } from '../types/Input.types';

/**
 * Content before or after the field of an `InputGroup`: a unit, an icon, a button... It has no role:
 * link text the field needs with `aria-describedby`, and hide a decorative icon with `aria-hidden`.
 *
 * @example
 * <InputGroup>
 *   <Input aria-label="Weight" aria-describedby="weight-unit" inputMode="decimal" />
 *   <InputGroupAddon id="weight-unit">kg</InputGroupAddon>
 * </InputGroup>
 *
 * @see https://naimikan.github.io/jarl/docs/components/input
 */
export const InputGroupAddon: JarlComponent<InputGroupAddonProps> = ({ className, ...props }) => (
  <div className={withClassName('jarl-input-group-addon', className)} {...props} />
);

InputGroupAddon.displayName = 'Jarl.InputGroupAddon';
