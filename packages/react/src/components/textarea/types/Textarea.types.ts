import type { ComponentPropsWithRef } from 'react';

import type { UseInputProps } from '@/components/input/types/Input.types';

/**
 * Props of `Textarea`: everything a native `<textarea>` accepts. `ref` and `className` go to the
 * `<textarea>`; the class is appended after `jarl-input jarl-textarea`.
 */
export type TextareaProps = UseInputProps<HTMLTextAreaElement> &
  Omit<ComponentPropsWithRef<'textarea'>, keyof UseInputProps<HTMLTextAreaElement>>;
