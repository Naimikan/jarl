'use client';

import { type FormEvent, useState } from 'react';

import { Input } from '@jarl-ui/react/input';

import { Button } from '@/components/wrappers/Button';

export const FormExample = () => {
  const [status, setStatus] = useState('');

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus(`Subscribed ${new FormData(event.currentTarget).get('email') || 'nobody'}.`);
  };

  return (
    <form
      onSubmit={submit}
      style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}
    >
      <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
        Email
        <Input autoComplete="email" name="email" placeholder="you@example.com" type="email" />
      </label>
      <Button onClick={() => setStatus('Nothing was submitted.')}>Preview</Button>
      <Button color="blue" type="submit">
        Subscribe
      </Button>
      <p aria-live="polite" style={{ flexBasis: '100%', margin: 0 }}>
        {status}
      </p>
    </form>
  );
};
