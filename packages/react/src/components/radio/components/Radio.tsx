'use client';

import { withClassName } from '@/utils/css/withClassName';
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

  const inputClassName = withClassName('jarl-radio', className);

  if (children === undefined || children === null || children === false || children === '') {
    return <input className={inputClassName} {...radioProps} />;
  }

  return (
    <label className="jarl-radio-label">
      <input className={inputClassName} {...radioProps} />
      {/* One element: in a flex label, a text with links would be laid out as columns. */}
      <span>{children}</span>
    </label>
  );
};

Radio.displayName = 'Jarl.Radio';
