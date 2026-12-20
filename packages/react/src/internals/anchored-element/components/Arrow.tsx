import type { ComponentPropsWithRef, ReactNode } from 'react';

import { withClassName } from '../../../utils/css/withClassName';

import './Arrow.styles.css';

interface ArrowProps extends ComponentPropsWithRef<'div'> {
  className?: string;
}

export const Arrow = ({ ref, className, ...props }: ArrowProps): ReactNode => (
  <div className={withClassName('jarl-anchored-element__arrow', className)} ref={ref} {...props} />
);
