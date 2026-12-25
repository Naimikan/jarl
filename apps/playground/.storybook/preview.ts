import type { Preview } from '@storybook/react-vite';

import '@jarl-ui/theme/index.css';
import './preview.css';

const preview: Preview = {
  globalTypes: {
    colorScheme: {
      description: 'Color scheme',
      toolbar: {
        icon: 'mirror',
        items: [
          { value: 'system', title: 'System' },
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { colorScheme: 'system' },
  beforeEach: ({ globals }) => {
    document.documentElement.dataset.colorScheme = globals.colorScheme;
  },
  parameters: {
    // axe runs on every story with the theme's real CSS, so it also checks color contrast, which the
    // unit tests (happy-dom, no styles) cannot. 'error' makes violations fail story tests.
    a11y: {
      test: 'error',
      // WCAG 2.5.8 (AA), off by default in axe.
      options: { rules: { 'target-size': { enabled: true } } },
    },
    // The same order as the website's sidebar.
    options: {
      storySort: {
        order: [
          'Components',
          ['Actions', 'Forms', 'Overlays'],
          'Utilities',
          ['useFloating', 'useAnchored'],
        ],
      },
    },
    controls: {
      expanded: true,
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
};

export default preview;
