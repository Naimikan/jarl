'use client';

import { useState } from 'react';

import { Switch } from '@jarl-ui/react/switch';

export const ControlledExample = () => {
  const [captions, setCaptions] = useState(false);

  return (
    <div>
      <Switch checked={captions} onCheckedChange={setCaptions}>
        Captions
      </Switch>
      <p>{captions ? 'What people say appears as text.' : 'The video plays without text.'}</p>
    </div>
  );
};
