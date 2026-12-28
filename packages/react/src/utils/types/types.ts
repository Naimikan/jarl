import type { ReactElement, ReactNode } from 'react';

/** Jarl components carry a `displayName` (`Jarl.<Name>`) for React DevTools. */
export type JarlComponent<P> = {
  (props: P): ReactNode;
  displayName: string;
};

/**
 * The element a part renders, instead of its own: an element whose props are merged with the
 * part's (`<a href="/" />`), or a function that gets the part's props and returns the element.
 */
export type RenderProp<P> = ReactElement | ((props: P) => ReactElement);

export type DataAttributes = Record<`data-${string}`, string | number | boolean | undefined>;

/**
 * The `role` a hook returns: the one in the props `P`, or its own when there is none. A `role` that may be
 * `undefined` can end up as either.
 */
export type GivenRole<P, Own extends string> = {
  // For a generic `P`, whose `role` TypeScript cannot know yet.
  role?: string;
  // `P extends unknown` looks at each member of a union: only some may have a `role`.
} & (P extends unknown
  ? 'role' extends keyof P
    ? {
        [K in keyof P as Extract<K, 'role'>]:
          | Extract<P[K], string>
          | (undefined extends P[K] ? Own | undefined : never);
      }
    : { role?: Own }
  : never);
