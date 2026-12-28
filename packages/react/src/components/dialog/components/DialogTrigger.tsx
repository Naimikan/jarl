'use client';

import { useButton } from '@/components/button/hooks/useButton';
import { getButtonDefaults } from '@/hooks/getButtonDefaults';
import { useRender } from '@/hooks/useRender';
import type { JarlComponent } from '@/utils/types/types';

import { useDialogContext } from '../hooks/useDialogContext';
import type { DialogPartRenderProps, DialogTriggerProps } from '../types/Dialog.types';

/**
 * The button that opens and closes the dialog. It renders a `<button>`, or the element in `render`.
 *
 * @example
 * <DialogTrigger render={<Button {...buttonTheme({ variant: 'outline' })}>Edit</Button>} />
 */
export const DialogTrigger: JarlComponent<DialogTriggerProps> = ({
  nativeButton,
  ref,
  render,
  ...props
}) => {
  const { getTriggerProps } = useDialogContext('DialogTrigger');
  const buttonProps = useButton({ ...getTriggerProps({ ...props, ref }), nativeButton });
  const { asked, defaults } = getButtonDefaults(props, buttonProps);

  return useRender<DialogPartRenderProps>(
    render,
    {
      ...buttonProps,
      // `false` would undo the `disabled` of the element in `render`.
      disabled: buttonProps.disabled || undefined,
      ...asked,
    } as DialogPartRenderProps,
    (rendered) => <button {...rendered} type={buttonProps.type} />,
    defaults as DialogPartRenderProps,
  );
};

DialogTrigger.displayName = 'Jarl.DialogTrigger';
