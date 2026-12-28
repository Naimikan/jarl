'use client';

import type { ReactNode } from 'react';

import { RadioGroupContext } from '@/components/radio/contexts/RadioGroup.context';

import { FieldContext, FieldControlContext } from '../contexts/Field.context';

/**
 * What floats over a `Field` or a `RadioGroup` is not part of it: its controls would take the label or the
 * name of the one behind.
 */
export const FieldBoundary = ({ children }: { children?: ReactNode }): ReactNode => (
  <FieldContext value={null}>
    <FieldControlContext value={null}>
      <RadioGroupContext value={null}>{children}</RadioGroupContext>
    </FieldControlContext>
  </FieldContext>
);
