/**
 * Appends the consumer's `className` to a component's own `jarl-*` class.
 *
 * Components only ever join two strings, so a general class-name helper would only add weight to the
 * consumer's bundle.
 */
export const withClassName = (baseClassName: string, className?: string): string =>
  className ? `${baseClassName} ${className}` : baseClassName;
