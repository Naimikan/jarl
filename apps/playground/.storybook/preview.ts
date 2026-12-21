import type { Preview } from '@storybook/react-vite';

import '@jarl/theme/index.css';

const preview: Preview = {
  parameters: {
    // axe runs on every story with the theme's real CSS, so it also checks color contrast, which the
    // unit tests (happy-dom, no styles) cannot. 'error' makes violations fail story tests.
    a11y: {
      test: 'error',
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
