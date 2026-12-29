'use client';

import { useState } from 'react';

import { Field, FieldDescription, FieldError, FieldLabel } from '@jarl-ui/react/field';
import { Textarea } from '@jarl-ui/react/textarea';

const LIMIT = 60;

export const CounterExample = () => {
  const [bio, setBio] = useState('I design forms and test them with people.');
  const left = LIMIT - bio.length;

  return (
    <Field>
      <FieldLabel>Bio</FieldLabel>
      <Textarea
        data-autogrow
        invalid={left < 0}
        name="bio"
        onValueChange={setBio}
        rows={3}
        value={bio}
      />
      <FieldDescription>
        {left < 0 ? `Characters over the limit: ${-left}` : `Characters left: ${left}`}
      </FieldDescription>
      <FieldError>{left < 0 && `Use ${LIMIT} characters or fewer.`}</FieldError>
    </Field>
  );
};
