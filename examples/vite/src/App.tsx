import { useState } from 'react';

import { Button } from '@jarl-ui/react/button';
import { Checkbox } from '@jarl-ui/react/checkbox';
import { buttonTheme } from '@jarl-ui/theme';

export const App = () => {
  const [accepted, setAccepted] = useState(false);
  const [count, setCount] = useState(0);

  return (
    <main>
      <h1>Jarl with Vite</h1>

      <Checkbox checked={accepted} onCheckedChange={setAccepted}>
        Count the clicks
      </Checkbox>

      <div className="actions">
        <Button
          disabled={!accepted}
          onClick={() => setCount((value) => value + 1)}
          {...buttonTheme({ color: 'blue' })}
        >
          Clicks: {count}
        </Button>
        <Button onClick={() => setCount(0)} {...buttonTheme({ variant: 'outline' })}>
          Reset
        </Button>
      </div>
    </main>
  );
};
