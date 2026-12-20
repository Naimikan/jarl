// The site follows the system's color scheme until the visitor picks the other one. Only that choice is
// stored, and picking the system's scheme again clears it, as VitePress does. Without a stored choice
// there is no `data-theme` and `color-scheme: light dark` in globals.css follows the system.

type Theme = 'light' | 'dark';

const THEME_STORAGE_KEY = 'jarl-theme';

// Before this key, the site stored the system's scheme on the first visit: that value is not a choice.
const LEGACY_THEME_STORAGE_KEY = 'theme';

const DARK_QUERY = '(prefers-color-scheme: dark)';

const systemTheme = (): Theme => (window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light');

// The choice when storage refused it (blocked, full, some private modes): it lasts until the page is
// left. `undefined` while storage works.
let unstoredTheme: Theme | null | undefined;

const storedTheme = (): Theme | null => {
  if (unstoredTheme !== undefined) {
    return unstoredTheme;
  }

  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);

    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
};

const applyStoredTheme = () => {
  const theme = storedTheme();

  if (theme) {
    document.documentElement.setAttribute('data-theme', theme);
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
};

const listeners = new Set<() => void>();

export const subscribeToTheme = (listener: () => void) => {
  const query = window.matchMedia(DARK_QUERY);
  // `key` is null when another tab clears the whole storage.
  const handleStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY || event.key === null) {
      applyStoredTheme();
      listener();
    }
  };

  listeners.add(listener);
  window.addEventListener('storage', handleStorage);
  query.addEventListener('change', listener);

  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', handleStorage);
    query.removeEventListener('change', listener);
  };
};

export const getTheme = (): Theme => storedTheme() ?? systemTheme();

export const setTheme = (theme: Theme) => {
  const choice = theme === systemTheme() ? null : theme;

  try {
    if (choice) {
      window.localStorage.setItem(THEME_STORAGE_KEY, choice);
    } else {
      window.localStorage.removeItem(THEME_STORAGE_KEY);
    }
  } catch {
    unstoredTheme = choice;
  }

  applyStoredTheme();

  for (const listener of listeners) {
    listener();
  }
};

// Runs in <head> before the first paint, so a stored choice never flashes the system's scheme.
export const THEME_SCRIPT = `(function () {
  try {
    localStorage.removeItem('${LEGACY_THEME_STORAGE_KEY}');
    var theme = localStorage.getItem('${THEME_STORAGE_KEY}');
    if (theme === 'light' || theme === 'dark') {
      document.documentElement.setAttribute('data-theme', theme);
    }
  } catch (e) {}
})();`;
