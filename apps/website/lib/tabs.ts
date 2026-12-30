import type { KeyboardEvent } from 'react';

/** With one of these, an arrow is a shortcut of the browser: Alt and the left arrow go back. */
export const hasModifier = (event: KeyboardEvent) =>
  event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;

/** The tab a key moves to in a WAI-ARIA tablist (arrows wrap, Home and End jump), or undefined. */
export const getTabFromKey = <T>(
  tabs: readonly T[],
  selected: T,
  event: KeyboardEvent,
): T | undefined => {
  if (hasModifier(event)) {
    return undefined;
  }

  const index = tabs.indexOf(selected);

  switch (event.key) {
    case 'ArrowLeft':
      return tabs[(index - 1 + tabs.length) % tabs.length];
    case 'ArrowRight':
      return tabs[(index + 1) % tabs.length];
    case 'Home':
      return tabs[0];
    case 'End':
      return tabs[tabs.length - 1];
    default:
      return undefined;
  }
};
