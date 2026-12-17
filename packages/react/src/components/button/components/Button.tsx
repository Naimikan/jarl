'use client';

import { cx } from '../../../utils/css/cx';
import { useButton } from '../hooks/useButton';
import type { ButtonProps } from '../types/Button.types';

export const Button = ({ children, className, ref, ...props }: ButtonProps) => {
  const buttonProps = useButton(props);

  return (
    <button className={cx('jarl-button', className)} ref={ref} {...buttonProps}>
      {children}
    </button>
  );
};

Button.displayName = 'Jarl.Button';
