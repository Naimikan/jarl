'use client';

import { type FormEvent, useRef, useState } from 'react';

import { Checkbox } from '@jarl-ui/react/checkbox';
import { FieldDescription, FieldError, FieldGroup, FieldLegend } from '@jarl-ui/react/field';

import { Button } from '@/components/wrappers/Button';

const TOPICS = ['Releases', 'Events', 'Offers'];

export const GroupExample = () => {
  const [error, setError] = useState('');
  const first = useRef<HTMLInputElement>(null);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!new FormData(event.currentTarget).has('topics')) {
      setError('Choose a topic.');
      first.current?.focus();
    }
  };

  return (
    <form className="field-example" onSubmit={submit}>
      <FieldGroup>
        <FieldLegend>Topics (at least one)</FieldLegend>
        {TOPICS.map((topic, index) => (
          <Checkbox
            invalid={error !== ''}
            key={topic}
            name="topics"
            onCheckedChange={() => setError('')}
            ref={index === 0 ? first : undefined}
            value={topic}
          >
            {topic}
          </Checkbox>
        ))}
        <FieldDescription>We write once a month.</FieldDescription>
        <FieldError>{error}</FieldError>
      </FieldGroup>
      <Button type="submit">Subscribe</Button>
    </form>
  );
};
