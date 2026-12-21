import { type Context, createContext } from 'react';

import type { UseDialogReturn } from '../types/Dialog.types';

export const DialogContext: Context<UseDialogReturn | null> = createContext<UseDialogReturn | null>(
  null,
);
