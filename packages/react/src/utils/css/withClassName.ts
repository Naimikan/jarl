/**
 * Appends the consumer's `className` to a component's own `jarl-*` class.
 *
 * Internal, not exported from `@jarl/react/utils`: components only ever join two strings, so a
 * general class-name helper would only add weight to the consumer's bundle.
 */
export const withClassName = (baseClassName: string, className?: string) =>
  className ? `${baseClassName} ${className}` : baseClassName;
