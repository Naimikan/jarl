'use client';

import { IconStar, IconStarFilled } from '@tabler/icons-react';

import { Button } from '@jarl-ui/react/button';
import { useInputNumber } from '@jarl-ui/react/input-number';

export const HookExample = () => {
  const { inputProps, hiddenInputProps, value, increment, decrement, canIncrement, canDecrement } =
    useInputNumber({ defaultValue: 3, max: 5, min: 0, name: 'rating' });

  return (
    <div className="rating">
      <label htmlFor={inputProps.id}>Rating</label>
      <div className="rating__row">
        <Button aria-label="One star less" disabled={!canDecrement} focusable onClick={decrement}>
          −
        </Button>
        <input className="jarl-input rating__field" {...inputProps} />
        {hiddenInputProps && <input {...hiddenInputProps} />}
        <Button aria-label="One star more" disabled={!canIncrement} focusable onClick={increment}>
          +
        </Button>
        <span aria-hidden="true" className="rating__stars">
          {[1, 2, 3, 4, 5].map((star) =>
            value !== null && star <= value ? (
              <IconStarFilled key={star} size={16} />
            ) : (
              <IconStar key={star} size={16} />
            ),
          )}
        </span>
      </div>
    </div>
  );
};
