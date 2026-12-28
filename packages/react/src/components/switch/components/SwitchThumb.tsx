import { withClassName } from '@/utils/css/withClassName';
import type { JarlComponent } from '@/utils/types/types';

import type { SwitchThumbProps } from '../types/Switch.types';

/**
 * The part of a switch that moves, with any content: an icon, a letter... It is decorative and hidden from
 * assistive technologies, which get the state from the `Switch`. Render it after the `Switch`, inside a
 * `SwitchControl`.
 *
 * @example
 * <SwitchControl>
 *   <Switch aria-label="Mute" checked={muted} onCheckedChange={setMuted} />
 *   <SwitchThumb>{muted ? <MutedIcon /> : <SoundIcon />}</SwitchThumb>
 * </SwitchControl>
 *
 * @see https://naimikan.github.io/jarl/docs/components/switch
 */
export const SwitchThumb: JarlComponent<SwitchThumbProps> = ({
  'aria-hidden': ariaHidden = 'true',
  className,
  ...props
}) => (
  <span
    aria-hidden={ariaHidden}
    className={withClassName('jarl-switch-thumb', className)}
    {...props}
  />
);

SwitchThumb.displayName = 'Jarl.SwitchThumb';
