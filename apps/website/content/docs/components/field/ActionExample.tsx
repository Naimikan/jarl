'use client';

import { useActionState } from 'react';

import { Field, FieldError, FieldLabel } from '@jarl-ui/react/field';
import { InputNumber } from '@jarl-ui/react/input-number';

import { Button } from '@/components/wrappers/Button';

interface State {
  booked: string;
  error: string;
  seats: number;
}

// Stands in for your server, which knows how many seats are left.
const book = async (_: State, data: FormData): Promise<State> => {
  await new Promise((resolve) => setTimeout(resolve, 500));

  const seats = Number(data.get('seats'));

  return seats > 4
    ? { booked: '', error: 'Only 4 seats are left.', seats }
    : { booked: `Seats booked: ${seats}.`, error: '', seats };
};

export const ActionExample = () => {
  const [state, action, isPending] = useActionState(book, { booked: '', error: '', seats: 6 });
  // Empty while it is sent: the same error again would not be announced.
  const error = isPending ? '' : state.error;

  return (
    <form action={action} className="field-example">
      <Field>
        <FieldLabel>Seats</FieldLabel>
        <InputNumber defaultValue={state.seats} invalid={error !== ''} min={1} name="seats" />
        <FieldError>{error}</FieldError>
      </Field>
      <Button disabled={isPending} focusable type="submit">
        Book
      </Button>
      <p role="status">{isPending ? '' : state.booked}</p>
    </form>
  );
};
