'use client';

import type { JarlComponent } from '@/utils/types/types';

import { DialogContext } from '../contexts/Dialog.context';
import { useDialog } from '../hooks/useDialog';
import type { DialogProps } from '../types/Dialog.types';

/**
 * The root of a dialog. It renders no element: it holds the state that `DialogTrigger`,
 * `DialogContent` and the parts inside it share. It takes the options of `useDialog`.
 *
 * @example
 * <Dialog>
 *   <DialogTrigger>Delete</DialogTrigger>
 *   <DialogContent>
 *     <DialogTitle>Delete the file?</DialogTitle>
 *     <DialogDescription>It cannot be undone.</DialogDescription>
 *     <DialogClose>Cancel</DialogClose>
 *   </DialogContent>
 * </Dialog>
 *
 * @see https://naimikan.github.io/jarl/docs/components/dialog
 */
export const Dialog: JarlComponent<DialogProps> = ({ children, ...options }) => {
  const dialog = useDialog(options);

  return <DialogContext value={dialog}>{children}</DialogContext>;
};

Dialog.displayName = 'Jarl.Dialog';
