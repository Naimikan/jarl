/**
 * Appends the consumer's `className` to a component's own `jarl-*` class.
 *
 * Internal: components only ever join two strings, so they use this instead of `cx`, which also
 * accepts arrays, objects and numbers and costs more in the consumer's bundle.
 */
export const withClassName = (baseClassName: string, className?: string) =>
  className ? `${baseClassName} ${className}` : baseClassName;
