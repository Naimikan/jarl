import { useSyncExternalStore } from 'react';

const subscribeToNothing = () => () => {};

/** `false` on the server and in the render that hydrates its HTML, which have to match, and `true` after. */
export const useHydrated = (): boolean =>
  useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
