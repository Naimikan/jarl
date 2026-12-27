'use client';

import { useState } from 'react';

import { Switch } from '@jarl-ui/react/switch';

export const InvalidExample = () => {
  const [sharing, setSharing] = useState(false);

  return (
    <div>
      <Switch
        aria-describedby={sharing ? undefined : 'sharing-error'}
        checked={sharing}
        invalid={!sharing}
        onCheckedChange={setSharing}
      >
        Location sharing
      </Switch>
      <div role="alert">{!sharing && <p id="sharing-error">Turn it on to use the map.</p>}</div>
    </div>
  );
};
