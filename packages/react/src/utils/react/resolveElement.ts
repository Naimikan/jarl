import { Children, isValidElement, type ReactElement, type ReactNode } from 'react';

const isLazy = (node: unknown): node is ReactNode =>
  typeof node === 'object' &&
  node !== null &&
  (node as { $$typeof?: symbol }).$$typeof === Symbol.for('react.lazy');

/**
 * The element in `node`, if there is one. From a Server Component it can come as a lazy reference, when
 * the page is long or the element is async: React renders those as any other, but they have no props to
 * read. Suspends until it arrives.
 */
export const resolveElement = <P>(node: unknown): ReactElement<P> | undefined => {
  let element = node;

  if (isLazy(node)) {
    // The public way to read a lazy node. `Children.toArray` would change its key.
    Children.forEach(node, (child) => {
      element = child;
    });
  }

  return isValidElement<P>(element) ? element : undefined;
};
