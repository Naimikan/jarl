'use client';

import { useState } from 'react';

import { Checkbox } from '@jarl-ui/react/checkbox';

export const InvalidExample = () => {
  const [accepted, setAccepted] = useState(false);

  return (
    <div>
      <Checkbox
        aria-describedby={accepted ? undefined : 'accepted-error'}
        checked={accepted}
        invalid={!accepted}
        onCheckedChange={setAccepted}
      >
        I accept the terms
      </Checkbox>
      <div role="alert">
        {!accepted && <p id="accepted-error">Accept the terms to continue.</p>}
      </div>
    </div>
  );
};
