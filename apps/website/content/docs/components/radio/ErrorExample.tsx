'use client';

import { type FormEvent, useRef, useState } from 'react';

import { Field, FieldDescription, FieldError, FieldLabel } from '@jarl-ui/react/field';
import { Radio, RadioGroup } from '@jarl-ui/react/radio';

import { Button } from '@/components/wrappers/Button';

export const ErrorExample = () => {
  const [error, setError] = useState('');
  const first = useRef<HTMLInputElement>(null);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!new FormData(event.currentTarget).has('delivery')) {
      setError('Choose how you want to get it.');
      first.current?.focus();
    }
  };

  return (
    <form className="radio-example" noValidate onSubmit={submit}>
      <Field>
        <FieldLabel>Delivery</FieldLabel>
        <RadioGroup
          invalid={error !== ''}
          name="delivery"
          onValueChange={() => setError('')}
          required
        >
          <Radio ref={first} value="home">
            At home
          </Radio>
          <Radio value="store">In a store</Radio>
        </RadioGroup>
        <FieldDescription>Required. Both are free.</FieldDescription>
        <FieldError>{error}</FieldError>
      </Field>
      <Button type="submit">Continue</Button>
    </form>
  );
};
