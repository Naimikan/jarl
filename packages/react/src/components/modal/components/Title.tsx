'use client';

import type { ComponentProps, ElementType, PropsWithChildren, ReactNode } from 'react';

import { withClassName } from '../../../utils/css/withClassName';
import { useModalContext } from '../hooks/useModalContext';

import './Title.styles.css';

const DEFAULT_TAG = 'h2';

interface TitleBaseProps {
  className?: string;
}

export type TitleProps<T extends ElementType = typeof DEFAULT_TAG> =
  PropsWithChildren<TitleBaseProps> &
    Omit<ComponentProps<T>, keyof TitleBaseProps | 'as'> & {
      as?: T;
    };

// Generic over `as`, so it cannot use JarlComponent. `as` goes in the Modal migration (AGENTS.md).
type TitleComponent = {
  <T extends ElementType = typeof DEFAULT_TAG>(props: TitleProps<T>): ReactNode;
  displayName: string;
};

export const Title: TitleComponent = ({ as, children, className }) => {
  const { titleId } = useModalContext();

  const ComponentTag = as || DEFAULT_TAG;

  return (
    <ComponentTag className={withClassName('jarl-modal__title', className)} id={titleId}>
      {children}
    </ComponentTag>
  );
};

Title.displayName = 'Jarl.Modal.Content.Header.Title';
