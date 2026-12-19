'use client';

import { Portal } from '../../../internals/portal';
import { cx } from '../../../utils/css/cx';
import { useModalContext } from '../hooks/useModalContext';

import './Backdrop.styles.css';

export interface BackdropProps {
  className?: string;
}

export const Backdrop = ({ className }: BackdropProps) => {
  const { backdropId, appendTo, animationState } = useModalContext();

  return (
    <Portal
      appendTo={appendTo}
      aria-hidden={true}
      className={cx('jarl-modal__backdrop', className)}
      data-state={animationState}
      id={backdropId}
    />
  );
};

Backdrop.displayName = 'Jarl.Modal.Backdrop';
