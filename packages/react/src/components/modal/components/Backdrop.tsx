'use client';

import type { JarlComponent } from '@/utils/types/types';

import { Portal } from '../../../internals/portal';
import { withClassName } from '../../../utils/css/withClassName';
import { useModalContext } from '../hooks/useModalContext';

import './Backdrop.styles.css';

export interface BackdropProps {
  className?: string;
}

export const Backdrop: JarlComponent<BackdropProps> = ({ className }) => {
  const { backdropId, appendTo, animationState } = useModalContext();

  return (
    <Portal
      appendTo={appendTo}
      aria-hidden={true}
      className={withClassName('jarl-modal__backdrop', className)}
      data-state={animationState}
      id={backdropId}
    />
  );
};

Backdrop.displayName = 'Jarl.Modal.Backdrop';
