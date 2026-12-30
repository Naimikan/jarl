'use client';

import { useState } from 'react';

import { Field, FieldError, FieldLabel } from '@jarl-ui/react/field';
import { InputNumber } from '@jarl-ui/react/input-number';

export const InvalidTextExample = () => {
  const [error, setError] = useState(false);

  return (
    <Field>
      <FieldLabel>Length</FieldLabel>
      <InputNumber
        name="length"
        onBlur={(event) => setError(event.currentTarget.validity.patternMismatch)}
        onInvalid={(event) => setError(event.currentTarget.validity.patternMismatch)}
        onValueChange={() => setError(false)}
      />
      <FieldError>{error && 'Enter a number, such as 12.5.'}</FieldError>
    </Field>
  );
};
