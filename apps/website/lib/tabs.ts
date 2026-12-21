/** The tab a key moves to in a WAI-ARIA tablist (arrows wrap, Home and End jump), or undefined. */
export const getTabFromKey = <T>(tabs: readonly T[], selected: T, key: string): T | undefined => {
  const index = tabs.indexOf(selected);

  switch (key) {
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
