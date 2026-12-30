'use client';

import { type FormEvent, useState } from 'react';

import { Field, FieldDescription, FieldError, FieldLabel } from '@jarl-ui/react/field';
import { Input } from '@jarl-ui/react/input';

import { Button } from '@/components/wrappers/Button';

export const ValidationExample = () => {
  const [error, setError] = useState('');

  const showError = (event: FormEvent<HTMLInputElement>) => {
    // Without the bubble of the browser, which also moved the focus.
    event.preventDefault();
    event.currentTarget.focus();
    setError(
      event.currentTarget.validity.valueMissing
        ? 'Write your work email.'
        : 'Write the whole email, such as ada@example.com.',
    );
  };

  return (
    <form className="field-example" onSubmit={(event) => event.preventDefault()}>
      <Field>
        <FieldLabel>Work email</FieldLabel>
        <Input
          autoComplete="email"
          invalid={error !== ''}
          name="email"
          onInvalid={showError}
          onValueChange={() => setError('')}
          required
          type="email"
        />
        <FieldDescription>Required. We send the invoices here.</FieldDescription>
        <FieldError>{error}</FieldError>
      </Field>
      <Button type="submit">Save</Button>
    </form>
  );
};
