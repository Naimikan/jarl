import { useContext, useLayoutEffect } from 'react';

import { FieldContext, type FieldContextValue, type FieldPart } from '../contexts/Field.context';

/** Adds a part to its `Field` or its `FieldGroup`, and returns the id that links it. */
export const useFieldPart = (
  name: string,
  part: FieldPart,
  ownId: string | undefined,
): { field: FieldContextValue; id: string } => {
  const field = useContext(FieldContext);

  if (!field) {
    throw new Error(
      `Jarl: ${name} must be used inside a Field${part === 'label' ? '' : ' or a FieldGroup'}.`,
    );
  }

  if (part === 'label' && field.name === 'FieldGroup') {
    throw new Error(
      'Jarl: a FieldLabel names one control. Put both in a Field, or name the FieldGroup with a FieldLegend.',
    );
  }

  const { ids, register } = field;
  const id = ownId ?? ids[part];

  useLayoutEffect(() => register(part, id), [register, part, id]);

  return { field, id };
};
