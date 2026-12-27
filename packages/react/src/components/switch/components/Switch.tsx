'use client';

import { withClassName } from '@/utils/css/withClassName';
import type { JarlComponent } from '@/utils/types/types';

import { useSwitch } from '../hooks/useSwitch';
import type { SwitchProps } from '../types/Switch.types';

/**
 * A headless, accessible `<input type="checkbox" role="switch">`. With `children`, it is wrapped in a
 * `<label class="jarl-switch-label">`, next to a `<span>` with them; every other prop goes to the
 * `<input>`.
 *
 * @example
 * <Switch name="wifi">Wi-Fi</Switch>
 *
 * @see https://naimikan.github.io/jarl/docs/components/switch
 */
export const Switch: JarlComponent<SwitchProps> = ({ children, className, ref, ...props }) => {
  const switchProps = useSwitch({ ...props, ref });

  const inputClassName = withClassName('jarl-switch', className);

  if (children === undefined || children === null || children === false || children === '') {
    return <input className={inputClassName} {...switchProps} />;
  }

  return (
    <label className="jarl-switch-label">
      <input className={inputClassName} {...switchProps} />
      {/* One element: in a flex label, a text with links would be laid out as columns. */}
      <span>{children}</span>
    </label>
  );
};

Switch.displayName = 'Jarl.Switch';
