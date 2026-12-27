'use client';

import { startTransition, useActionState, useOptimistic } from 'react';

import { Switch } from '@jarl-ui/react/switch';

// Stands in for your server: it accepts turning the setting on, and fails to turn it off.
const saveDigest = async (enabled: boolean) => {
  await new Promise((resolve) => setTimeout(resolve, 1000));

  if (!enabled) {
    throw new Error('Not saved');
  }
};

interface State {
  error: string;
  saved: boolean;
}

const save = async (previous: State, enabled: boolean): Promise<State> => {
  try {
    await saveDigest(enabled);

    return { error: '', saved: enabled };
  } catch {
    const error = `Weekly digest is still ${previous.saved ? 'on' : 'off'}. The change was not saved.`;

    return { error, saved: previous.saved };
  }
};

export const SaveExample = () => {
  const [{ error, saved }, saveAction, isPending] = useActionState(save, {
    error: '',
    saved: false,
  });
  const [enabled, setEnabled] = useOptimistic(saved);

  const change = (next: boolean) =>
    startTransition(() => {
      setEnabled(next);
      saveAction(next);
    });

  return (
    <div>
      <Switch checked={enabled} onCheckedChange={change}>
        Weekly digest
      </Switch>
      <p role="alert">{isPending ? '' : error}</p>
    </div>
  );
};
