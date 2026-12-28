'use client';

import { useContext } from 'react';

import { withClassName } from '@/utils/css/withClassName';
import type { JarlComponent } from '@/utils/types/types';

import { FieldContext } from '../contexts/Field.context';
import type { FieldLegendProps } from '../types/Field.types';

/**
 * The name of a `FieldGroup`: a `<legend>` with the `jarl-field-legend` class. Write it directly in the
 * group, before the rest: the browser takes no other as its name.
 *
 * @example
 * <FieldLegend>Topics</FieldLegend>
 */
export const FieldLegend: JarlComponent<FieldLegendProps> = ({ className, ...props }) => {
  if (useContext(FieldContext)?.name !== 'FieldGroup') {
    throw new Error(
      'Jarl: FieldLegend must be used inside a FieldGroup. The name of a Field is its FieldLabel.',
    );
  }

  return <legend className={withClassName('jarl-field-legend', className)} {...props} />;
};

FieldLegend.displayName = 'Jarl.FieldLegend';
