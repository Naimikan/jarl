export const isDefined = (value?: unknown): value is NonNullable<unknown> | null =>
  typeof value !== 'undefined';
