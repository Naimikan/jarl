'use client';

import type { ComponentProps } from 'react';

import { Field, FieldDescription, FieldLabel, useField } from '@jarl-ui/react/field';

const Slider = (props: ComponentProps<'input'>) => <input type="range" {...useField(props)} />;

export const HookExample = () => (
  <div className="field-example">
    <Field>
      <FieldLabel>Volume</FieldLabel>
      <Slider defaultValue={60} name="volume" />
      <FieldDescription>For the alerts, not for the calls.</FieldDescription>
    </Field>
  </div>
);
