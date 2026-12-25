'use client';

import { useState } from 'react';

import { Input } from '@jarl-ui/react/input';

export const ControlledExample = () => {
  const [name, setName] = useState('');

  return (
    <div>
      <label htmlFor="controlled-name">Name</label>
      <Input id="controlled-name" onValueChange={setName} value={name} />
      <p>{name ? `Hello, ${name}.` : 'Type your name.'}</p>
    </div>
  );
};
