'use client';

import { useCheckbox } from '@/components/checkbox/hooks/useCheckbox';

import type { UseSwitchProps, UseSwitchReturn } from '../types/Switch.types';

/**
 * The behavior of `Switch` with no markup and no styles. Spread the result on your element.
 *
 * Set `nativeInput: false` when the element is not an `<input type="checkbox">`: the hook then adds the
 * state and the keyboard. It is not checked at runtime.
 *
 * Inside a `Field`, it takes its label, its description and its error.
 *
 * @example
 * const SettingCard = ({ children, ...props }) => {
 *   const switchProps = useSwitch({ nativeInput: false, ...props });
 *
 *   return <div className="setting-card" {...switchProps}>{children}</div>;
 * };
 *
 * @see https://naimikan.github.io/jarl/docs/components/switch
 */
export const useSwitch = <E extends HTMLElement, P extends UseSwitchProps<E>>(
  props: P & UseSwitchProps<E>,
): UseSwitchReturn<E, P> => {
  // A switch has no mixed state: ARIA reads `aria-checked="mixed"` on it as off.
  const checkboxProps = useCheckbox<E, P>({ ...props, indeterminate: false });

  return { ...checkboxProps, role: 'switch' } as unknown as UseSwitchReturn<E, P>;
};
