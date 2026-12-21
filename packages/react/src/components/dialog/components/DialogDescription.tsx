'use client';

import { useRender } from '@/hooks/useRender';
import { withClassName } from '@/utils/css/withClassName';
import type { JarlComponent } from '@/utils/types/types';

import { useDialogContext } from '../hooks/useDialogContext';
import type { DialogDescriptionProps, DialogPartRenderProps } from '../types/Dialog.types';

/**
 * Text that describes the dialog: a `<p>` with the `jarl-dialog-description` class, or the element in
 * `render`. The dialog points to it with `aria-describedby`.
 *
 * @example
 * <DialogDescription>It cannot be undone.</DialogDescription>
 */
export const DialogDescription: JarlComponent<DialogDescriptionProps> = ({
  className,
  ref,
  render,
  ...props
}) => {
  const { getDescriptionProps } = useDialogContext('DialogDescription');

  return useRender<DialogPartRenderProps>(
    render,
    getDescriptionProps({
      ...props,
      className: withClassName('jarl-dialog-description', className),
      ref,
    }) as DialogPartRenderProps,
    (rendered) => <p {...rendered} />,
  );
};

DialogDescription.displayName = 'Jarl.DialogDescription';
