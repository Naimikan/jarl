import { useContext } from 'react';

import { ModalContext } from '../contexts/Modal.context';
import type { ModalContextType } from '../types/Modal.types';

export const useModalContext = (): ModalContextType => {
  const modalContext = useContext(ModalContext);

  if (!modalContext) {
    throw new Error('useModalContext must be used within a Modal.');
  }

  return modalContext;
};
