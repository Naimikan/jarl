'use client';

import { useState } from 'react';

import { InputNumber } from '@jarl-ui/react/input-number';

export const ControlledExample = () => {
  const [guests, setGuests] = useState<number | null>(2);

  return (
    <div>
      <label htmlFor="controlled-guests">Guests</label>
      <InputNumber
        id="controlled-guests"
        max={12}
        min={1}
        onValueChange={setGuests}
        value={guests}
      />
      <p>{guests === null ? 'How many guests?' : `A table for ${guests}.`}</p>
    </div>
  );
};
