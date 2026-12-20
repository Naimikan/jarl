import { type Context, createContext } from 'react';

import type { ModalContextType } from '../types/Modal.types';

export const ModalContext: Context<ModalContextType | null> =
  createContext<ModalContextType | null>(null);
