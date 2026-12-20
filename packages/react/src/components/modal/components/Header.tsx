import type { ReactNode } from 'react';

import type { JarlComponent } from '@/utils/types/types';

import { withClassName } from '../../../utils/css/withClassName';

import './Header.styles.css';

export interface HeaderProps {
  children: ReactNode;
  className?: string;
}

export const Header: JarlComponent<HeaderProps> = ({ children, className }) => (
  <div className={withClassName('jarl-modal__header', className)}>{children}</div>
);

Header.displayName = 'Jarl.Modal.Content.Header';
