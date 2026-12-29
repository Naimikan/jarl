/** Joins lists separated by spaces, such as ids or classes, with each one once: browsers read a repeated id twice. */
export const joinTokens = (...lists: (string | undefined)[]): string | undefined =>
  [...new Set(lists.join(' ').trim().split(/\s+/))].join(' ') || undefined;
