'use client';

import { useState } from 'react';

import { Field, FieldDescription, FieldError, FieldLabel } from '@jarl-ui/react/field';
import { InputNumber } from '@jarl-ui/react/input-number';

import { Button } from '@/components/wrappers/Button';

const MIN = 1;
const MAX = 1000;

const getError = (amount: number | null) => {
  if (amount === null) {
    return 'Enter a number, such as 250.';
  }

  return amount > MAX ? 'You can send 1,000 at most.' : 'You can send 1 or more.';
};

export const OutOfRangeExample = () => {
  const [amount, setAmount] = useState<number | null>(null);
  const [stopped, setStopped] = useState(false);
  const [sent, setSent] = useState(false);

  return (
    <form
      className="input-number-example"
      onSubmit={(event) => {
        event.preventDefault();
        setSent(true);
      }}
    >
      <Field>
        <FieldLabel>Amount</FieldLabel>
        <InputNumber
          keepOutOfRange
          locale="en-US"
          max={MAX}
          min={MIN}
          name="amount"
          onBlur={(event) => setStopped(event.currentTarget.validity.patternMismatch)}
          onInvalid={(event) => {
            if (event.currentTarget.validity.patternMismatch) {
              // Without the message of the browser, which would cover yours.
              event.preventDefault();
              event.currentTarget.focus();
              setStopped(true);
            }
          }}
          onValueChange={(value) => {
            setAmount(value);
            setStopped(false);
            setSent(false);
          }}
          required
          value={amount}
        />
        <FieldDescription>Required. From 1 to 1,000.</FieldDescription>
        <FieldError>{stopped && getError(amount)}</FieldError>
      </Field>
      <Button type="submit">Send</Button>
      <p role="status">{sent && `${amount} sent.`}</p>
    </form>
  );
};
