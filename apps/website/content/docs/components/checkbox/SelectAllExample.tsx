'use client';

import { useState } from 'react';

import { Checkbox } from '@jarl-ui/react/checkbox';

const TOPPINGS = ['Cheese', 'Mushrooms', 'Olives'];

export const SelectAllExample = () => {
  const [selected, setSelected] = useState(['Cheese']);

  const all = selected.length === TOPPINGS.length;
  const some = selected.length > 0 && !all;

  const toggle = (topping: string, checked: boolean) =>
    setSelected((current) =>
      checked ? [...current, topping] : current.filter((each) => each !== topping),
    );

  return (
    <fieldset className="toppings">
      <legend>Toppings</legend>
      <Checkbox
        checked={all}
        indeterminate={some}
        onCheckedChange={(checked) => setSelected(checked ? TOPPINGS : [])}
      >
        All toppings
      </Checkbox>
      <ul>
        {TOPPINGS.map((topping) => (
          <li key={topping}>
            <Checkbox
              checked={selected.includes(topping)}
              onCheckedChange={(checked) => toggle(topping, checked)}
            >
              {topping}
            </Checkbox>
          </li>
        ))}
      </ul>
    </fieldset>
  );
};
