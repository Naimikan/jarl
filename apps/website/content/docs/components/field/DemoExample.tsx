'use client';

import { useState } from 'react';

import { Field, FieldError, FieldLabel } from '@jarl-ui/react/field';
import { Input } from '@jarl-ui/react/input';

import { Button } from '@/components/wrappers/Button';

export const DemoExample = () => {
  const [error, setError] = useState('');

  return (
    <div className="field-example field-example--demo" data-demo-layout>
      <form onSubmit={(event) => event.preventDefault()}>
        <Field>
          <FieldLabel>Work email</FieldLabel>
          <Input
            autoComplete="email"
            invalid={error !== ''}
            name="email"
            onInvalid={(event) => {
              event.preventDefault();
              event.currentTarget.focus();
              setError('Write your work email.');
            }}
            onValueChange={() => setError('')}
            required
            type="email"
          />
          <FieldError>{error}</FieldError>
        </Field>
        <Button type="submit">Save</Button>
      </form>
    </div>
  );
};
