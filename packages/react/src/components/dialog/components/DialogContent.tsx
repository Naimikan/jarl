'use client';

import { FieldBoundary } from '@/components/field/components/FieldBoundary';
import { withClassName } from '@/utils/css/withClassName';
import type { JarlComponent } from '@/utils/types/types';

import { useDialogContext } from '../hooks/useDialogContext';
import type { DialogContentProps } from '../types/Dialog.types';

/**
 * The dialog itself: a `<div>` with the `jarl-dialog` class, shown in the browser's top layer while
 * the dialog is open. Its backdrop is its `::backdrop`.
 *
 * @example
 * <DialogContent aria-label="Keyboard shortcuts">…</DialogContent>
 */
export const DialogContent: JarlComponent<DialogContentProps> = ({ className, ref, ...props }) => {
  const { getDialogProps } = useDialogContext('DialogContent');

  return (
    <FieldBoundary>
      <div
        {...getDialogProps({ ...props, ref })}
        className={withClassName('jarl-dialog', className)}
      />
    </FieldBoundary>
  );
};

DialogContent.displayName = 'Jarl.DialogContent';
