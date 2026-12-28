'use client';

import { type FocusEvent, useRef, useState } from 'react';

import { Field, FieldDescription, FieldError, FieldLabel } from '@jarl-ui/react/field';
import { Input } from '@jarl-ui/react/input';

// Stands in for your server.
const isTaken = async (username: string) => {
  await new Promise((resolve) => setTimeout(resolve, 1000));

  return username === 'admin';
};

export const AsyncExample = () => {
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const current = useRef('');

  const change = (username: string) => {
    current.current = username;
    setStatus('');
    setError('');
  };

  const check = async (event: FocusEvent<HTMLInputElement>) => {
    const username = event.currentTarget.value;

    if (!username || error) {
      return;
    }

    setStatus('Checking that it is free…');
    const taken = await isTaken(username);

    // The user may have written another one meanwhile.
    if (username === current.current) {
      setStatus(taken ? '' : `${username} is free.`);
      setError(taken ? `${username} is taken. Try another one.` : '');
    }
  };

  return (
    <div className="field-example">
      <Field>
        <FieldLabel>Username</FieldLabel>
        <Input
          autoComplete="username"
          invalid={error !== ''}
          name="username"
          onBlur={check}
          onValueChange={change}
        />
        <FieldDescription>
          Write admin to see the error. <span role="status">{status}</span>
        </FieldDescription>
        <FieldError>{error}</FieldError>
      </Field>
    </div>
  );
};
