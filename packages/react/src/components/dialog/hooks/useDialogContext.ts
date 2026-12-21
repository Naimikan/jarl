import { useContext } from 'react';

import { DialogContext } from '../contexts/Dialog.context';
import type { UseDialogReturn } from '../types/Dialog.types';

export const useDialogContext = (part: string): UseDialogReturn => {
  const dialog = useContext(DialogContext);

  if (!dialog) {
    throw new Error(`Jarl: ${part} must be used inside a Dialog.`);
  }

  return dialog;
};
