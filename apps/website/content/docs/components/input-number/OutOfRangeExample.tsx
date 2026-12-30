'use client';

import { type SyntheticEvent, useState } from 'react';

import { Field, FieldDescription, FieldError, FieldLabel } from '@jarl-ui/react/field';
import { InputNumber } from '@jarl-ui/react/input-number';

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

  const check = (event: SyntheticEvent<HTMLInputElement>) =>
    setStopped(event.currentTarget.validity.patternMismatch);

  return (
    <Field>
      <FieldLabel>Amount</FieldLabel>
      <InputNumber
        keepOutOfRange
        max={MAX}
        min={MIN}
        name="amount"
        onBlur={check}
        onInvalid={check}
        onValueChange={(value) => {
          setAmount(value);
          setStopped(false);
        }}
        value={amount}
      />
      <FieldDescription>From 1 to 1,000.</FieldDescription>
      <FieldError>{stopped && getError(amount)}</FieldError>
    </Field>
  );
};
