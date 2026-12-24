'use client';

import { useButton } from '@/components/button/hooks/useButton';
import { useRender } from '@/hooks/useRender';
import { withClassName } from '@/utils/css/withClassName';
import type { JarlComponent } from '@/utils/types/types';

import { useDialogContext } from '../hooks/useDialogContext';
import type { DialogCloseProps, DialogPartRenderProps } from '../types/Dialog.types';

/**
 * A button that closes the dialog, with the `jarl-dialog-close` class. It renders a `<button>`, or
 * the element in `render`. Give an icon-only one an `aria-label`.
 *
 * @example
 * <DialogClose aria-label="Close">×</DialogClose>
 */
export const DialogClose: JarlComponent<DialogCloseProps> = ({
  className,
  nativeButton,
  ref,
  render,
  ...props
}) => {
  const { getCloseProps } = useDialogContext('DialogClose');
  const buttonProps = useButton({ ...getCloseProps({ ...props, ref }), nativeButton });

  return useRender<DialogPartRenderProps>(
    render,
    {
      ...buttonProps,
      className: withClassName('jarl-dialog-close', className),
      // `false` would undo the `disabled` of the element in `render`.
      disabled: buttonProps.disabled || undefined,
    } as DialogPartRenderProps,
    (rendered) => <button {...rendered} type={buttonProps.type} />,
  );
};

DialogClose.displayName = 'Jarl.DialogClose';
