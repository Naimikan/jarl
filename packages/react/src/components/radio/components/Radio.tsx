'use client';

import { withClassName } from '@/utils/css/withClassName';
import { withLabel } from '@/utils/react/withLabel';
import type { JarlComponent } from '@/utils/types/types';

import { useRadio } from '../hooks/useRadio';
import type { RadioProps } from '../types/Radio.types';

/**
 * One option of a `RadioGroup`: a headless, accessible `<input type="radio">`. With `children`, it is
 * wrapped in a `<label class="jarl-radio-label">`, next to a `<span>` with them; every other prop goes to
 * the `<input>`.
 *
 * @example
 * <Radio value="pro">Pro</Radio>
 *
 * @see https://naimikan.github.io/jarl/docs/components/radio
 */
export const Radio: JarlComponent<RadioProps> = ({ children, className, ref, ...props }) => {
  const radioProps = useRadio({ ...props, ref });

  return withLabel(
    <input className={withClassName('jarl-radio', className)} {...radioProps} />,
    children,
    'jarl-radio-label',
  );
};

Radio.displayName = 'Jarl.Radio';
