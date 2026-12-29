'use client';

import { useState } from 'react';

import { Button } from '@jarl-ui/react/button';
import { Textarea } from '@jarl-ui/react/textarea';

const TEMPLATE = `Hello,

I would like to change my booking to another day.

Thank you.`;

export const ControlledExample = () => {
  const [message, setMessage] = useState('');

  return (
    <div>
      <label htmlFor="controlled-message">Message</label>
      <Textarea
        data-autogrow
        id="controlled-message"
        onValueChange={setMessage}
        rows={3}
        value={message}
      />
      <div>
        <Button onClick={() => setMessage(TEMPLATE)}>Use a template</Button>
      </div>
    </div>
  );
};
