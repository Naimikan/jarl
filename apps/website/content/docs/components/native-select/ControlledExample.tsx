'use client';

import { useState } from 'react';

import { NativeSelect } from '@jarl-ui/react/native-select';

type Order = 'name' | 'newest' | 'size';

const FILES = [
  { name: 'budget.pdf', day: 3, size: 120 },
  { name: 'logo.svg', day: 9, size: 4 },
  { name: 'agenda.txt', day: 5, size: 1 },
];

const COMPARE: Record<Order, (a: (typeof FILES)[number], b: (typeof FILES)[number]) => number> = {
  name: (a, b) => a.name.localeCompare(b.name),
  newest: (a, b) => b.day - a.day,
  size: (a, b) => b.size - a.size,
};

export const ControlledExample = () => {
  const [order, setOrder] = useState<Order>('newest');

  return (
    <div className="native-select-example">
      <label htmlFor="order">Sort by</label>
      <NativeSelect id="order" onValueChange={setOrder} value={order}>
        <option value="newest">Newest first</option>
        <option value="name">Name</option>
        <option value="size">Largest first</option>
      </NativeSelect>
      <ol>
        {FILES.toSorted(COMPARE[order]).map(({ name }) => (
          <li key={name}>{name}</li>
        ))}
      </ol>
    </div>
  );
};
