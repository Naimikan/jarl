'use client';

import { type FormEvent, useState } from 'react';

import { Button } from '@jarl-ui/react/button';
import { Checkbox } from '@jarl-ui/react/checkbox';

export const CardExample = () => {
  const [status, setStatus] = useState('');

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const addons = new FormData(event.currentTarget).getAll('addons');
    setStatus(addons.length > 0 ? `Submitted: ${addons.join(', ')}.` : 'Submitted: no add-ons.');
  };

  return (
    <form className="addons" onSubmit={submit}>
      <label className="addon-card">
        <Checkbox defaultChecked name="addons" value="backups" />
        <span>
          <strong>Daily backups</strong>
          <span>Kept for 30 days.</span>
        </span>
      </label>
      <label className="addon-card">
        <Checkbox name="addons" value="support" />
        <span>
          <strong>Priority support</strong>
          <span>Answers within 4 hours.</span>
        </span>
      </label>
      <Button type="submit">Submit</Button>
      <p aria-live="polite">{status}</p>
    </form>
  );
};
