import { withClassName } from '@/utils/css/withClassName';
import type { JarlComponent } from '@/utils/types/types';

import type { SwitchControlProps } from '../types/Switch.types';

/**
 * Holds a `Switch` and the `SwitchThumb` drawn over it, in that order. Give the `Switch` no children here:
 * label it with a `<label>` around the control, or with `aria-label`.
 *
 * @example
 * <SwitchControl>
 *   <Switch aria-label="Dark mode" checked={dark} onCheckedChange={setDark} />
 *   <SwitchThumb>{dark ? <MoonIcon /> : <SunIcon />}</SwitchThumb>
 * </SwitchControl>
 *
 * @see https://naimikan.github.io/jarl/docs/components/switch
 */
export const SwitchControl: JarlComponent<SwitchControlProps> = ({ className, ...props }) => (
  <span className={withClassName('jarl-switch-control', className)} {...props} />
);

SwitchControl.displayName = 'Jarl.SwitchControl';
