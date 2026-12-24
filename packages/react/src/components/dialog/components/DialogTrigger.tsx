'use client';

import { useButton } from '@/components/button/hooks/useButton';
import { useRender } from '@/hooks/useRender';
import type { JarlComponent } from '@/utils/types/types';

import { useDialogContext } from '../hooks/useDialogContext';
import type { DialogPartRenderProps, DialogTriggerProps } from '../types/Dialog.types';

/**
 * The button that opens and closes the dialog. It renders a `<button>`, or the element in `render`.
 *
 * @example
 * <DialogTrigger render={<Button {...buttonTheme({ variant: 'outline' })} />}>Edit</DialogTrigger>
 */
export const DialogTrigger: JarlComponent<DialogTriggerProps> = ({
  nativeButton,
  ref,
  render,
  ...props
}) => {
  const { getTriggerProps } = useDialogContext('DialogTrigger');
  const buttonProps = useButton({ ...getTriggerProps({ ...props, ref }), nativeButton });

  return useRender<DialogPartRenderProps>(
    render,
    // `false` would undo the `disabled` of the element in `render`.
    { ...buttonProps, disabled: buttonProps.disabled || undefined } as DialogPartRenderProps,
    (rendered) => <button {...rendered} type={buttonProps.type} />,
  );
};

DialogTrigger.displayName = 'Jarl.DialogTrigger';
