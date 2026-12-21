'use client';

import { useRender } from '@/hooks/useRender';
import { withClassName } from '@/utils/css/withClassName';
import type { JarlComponent } from '@/utils/types/types';

import { useDialogContext } from '../hooks/useDialogContext';
import type { DialogPartRenderProps, DialogTitleProps } from '../types/Dialog.types';

/**
 * The heading that names the dialog: an `<h2>` with the `jarl-dialog-title` class, or the element in
 * `render`. The dialog points to it with `aria-labelledby`.
 *
 * @example
 * <DialogTitle render={<h3 />}>Shipping address</DialogTitle>
 */
export const DialogTitle: JarlComponent<DialogTitleProps> = ({
  className,
  ref,
  render,
  ...props
}) => {
  const { getTitleProps } = useDialogContext('DialogTitle');

  return useRender<DialogPartRenderProps>(
    render,
    getTitleProps({
      ...props,
      className: withClassName('jarl-dialog-title', className),
      ref,
    }) as DialogPartRenderProps,
    (rendered) => <h2 {...rendered} />,
  );
};

DialogTitle.displayName = 'Jarl.DialogTitle';
