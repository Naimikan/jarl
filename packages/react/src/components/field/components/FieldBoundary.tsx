'use client';

import type { ReactNode } from 'react';

import { FieldContext, FieldControlContext } from '../contexts/Field.context';

/** What floats over a `Field` is not part of it: its controls would take the label of the one behind. */
export const FieldBoundary = ({ children }: { children?: ReactNode }): ReactNode => (
  <FieldContext value={null}>
    <FieldControlContext value={null}>{children}</FieldControlContext>
  </FieldContext>
);
