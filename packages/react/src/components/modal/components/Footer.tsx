import type { ReactNode } from 'react';

import type { JarlComponent } from '@/utils/types/types';

import { withClassName } from '../../../utils/css/withClassName';

import './Footer.styles.css';

export interface FooterProps {
  children: ReactNode;
  className?: string;
}

export const Footer: JarlComponent<FooterProps> = ({ children, className }) => (
  <div className={withClassName('jarl-modal__footer', className)}>{children}</div>
);

Footer.displayName = 'Jarl.Modal.Content.Footer';
