import type { ReactNode } from 'react';

/** Jarl components carry a `displayName` (`Jarl.<Name>`) for React DevTools. */
export type JarlComponent<P> = {
  (props: P): ReactNode;
  displayName: string;
};

export type DataAttributes = Record<`data-${string}`, string | number | boolean | undefined>;
