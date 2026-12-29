'use client';

import { useInput } from '@/components/input/hooks/useInput';
import { withClassName } from '@/utils/css/withClassName';
import type { JarlComponent } from '@/utils/types/types';

import type { TextareaProps } from '../types/Textarea.types';

/**
 * A headless, accessible `<textarea>`, for text of more than one line. Every prop goes to the
 * `<textarea>`, so a `<label htmlFor>`, `ref`, `name` and the browser's validation work as on a native
 * field. With `data-autogrow`, the theme makes it grow with its text.
 *
 * @example
 * <label htmlFor="message">Message</label>
 * <Textarea id="message" name="message" rows={3} data-autogrow />
 *
 * @see https://naimikan.github.io/jarl/docs/components/textarea
 */
export const Textarea: JarlComponent<TextareaProps> = ({ className, ...props }) => {
  const textareaProps = useInput<HTMLTextAreaElement, typeof props>(props);

  return (
    <textarea className={withClassName('jarl-input jarl-textarea', className)} {...textareaProps} />
  );
};

Textarea.displayName = 'Jarl.Textarea';
