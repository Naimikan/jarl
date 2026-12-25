'use client';

import { useState } from 'react';

import { Checkbox } from '@jarl-ui/react/checkbox';

export const ControlledExample = () => {
  const [subscribed, setSubscribed] = useState(false);

  return (
    <div>
      <Checkbox checked={subscribed} onCheckedChange={setSubscribed}>
        Send me the newsletter
      </Checkbox>
      <p aria-live="polite">
        {subscribed ? 'You will get the newsletter.' : 'You will not get the newsletter.'}
      </p>
    </div>
  );
};
