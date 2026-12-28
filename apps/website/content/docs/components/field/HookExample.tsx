'use client';

import type { ComponentProps } from 'react';

import { Field, FieldDescription, FieldLabel, useField } from '@jarl-ui/react/field';

const Select = (props: ComponentProps<'select'>) => (
  <select className="field-example__select" {...useField(props)} />
);

export const HookExample = () => (
  <div className="field-example">
    <Field>
      <FieldLabel>Time zone</FieldLabel>
      <Select defaultValue="cet" name="time-zone">
        <option value="wet">Lisbon</option>
        <option value="cet">Madrid</option>
        <option value="eet">Athens</option>
      </Select>
      <FieldDescription>For the times in your calendar.</FieldDescription>
    </Field>
  </div>
);
