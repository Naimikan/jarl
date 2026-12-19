import type { ReactNode } from 'react';

import { withClassName } from '../../../utils/css/withClassName';

import './Body.styles.css';

export interface BodyProps {
  children: ReactNode;
  className?: string;
}

export const Body = ({ children, className }: BodyProps) => (
  <div className={withClassName('jarl-modal__body', className)}>{children}</div>
);

Body.displayName = 'Jarl.Modal.Content.Body';
