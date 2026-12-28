'use client';

import { withClassName } from '@/utils/css/withClassName';
import type { JarlComponent } from '@/utils/types/types';

import { FieldContext, FieldControlContext } from '../contexts/Field.context';
import { useFieldParts } from '../hooks/useFieldParts';
import type { FieldProps } from '../types/Field.types';

/**
 * A control with its label, its help and its error, linked with no ids to write: a `<div>` with the
 * `jarl-field` class. `Input`, `InputNumber`, `Checkbox`, `RadioGroup` and `Switch` connect by themselves, and any other
 * control with `useField`. What is about the control, such as `invalid` or `required`, goes on it.
 *
 * @example
 * <Field>
 *   <FieldLabel>Email</FieldLabel>
 *   <Input type="email" name="email" required invalid={!!error} />
 *   <FieldDescription>We send the invoice here.</FieldDescription>
 *   <FieldError>{error}</FieldError>
 * </Field>
 *
 * @see https://naimikan.github.io/jarl/docs/components/field
 */
export const Field: JarlComponent<FieldProps> = ({ className, ...props }) => {
  const field = useFieldParts('Field');

  return (
    <FieldContext value={field}>
      <FieldControlContext value={field}>
        <div className={withClassName('jarl-field', className)} {...props} />
      </FieldControlContext>
    </FieldContext>
  );
};

Field.displayName = 'Jarl.Field';
