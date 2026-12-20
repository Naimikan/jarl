import { useContext } from 'react';

import { AnchoredElementContext } from '../components/AnchoredElement';
import type { AnchoredElementContextType } from '../types/AnchoredElement.types';

export const useAnchoredContext = (): AnchoredElementContextType => {
  const anchoredContext = useContext(AnchoredElementContext);

  if (!anchoredContext) {
    throw new Error('useAnchoredContext must be used within an AnchoredElement.');
  }

  return anchoredContext;
};
