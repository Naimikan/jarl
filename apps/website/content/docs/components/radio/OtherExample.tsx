'use client';

import { useState } from 'react';

import { Field, FieldLabel } from '@jarl-ui/react/field';
import { Input } from '@jarl-ui/react/input';
import { Radio, RadioGroup } from '@jarl-ui/react/radio';

export const OtherExample = () => {
  const [source, setSource] = useState<string | null>(null);

  return (
    <div className="radio-example">
      <Field>
        <FieldLabel>How did you find us?</FieldLabel>
        <RadioGroup name="source" onValueChange={setSource} value={source}>
          <Radio value="search">A search</Radio>
          <Radio value="friend">A friend</Radio>
          <Radio value="other">Other</Radio>
          {source === 'other' && (
            <Field>
              <FieldLabel>Where</FieldLabel>
              <Input name="source-other" />
            </Field>
          )}
        </RadioGroup>
      </Field>
    </div>
  );
};
