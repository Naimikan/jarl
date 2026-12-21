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
