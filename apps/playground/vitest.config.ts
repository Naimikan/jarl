import { fileURLToPath } from 'node:url';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

const configDir = fileURLToPath(new URL('./.storybook', import.meta.url));

// Every story runs as a test in Chromium, once per color scheme: its play function, then axe with the
// theme's CSS (preview.ts sets `a11y.test` to 'error').
const storyProject = (colorScheme: 'light' | 'dark') => ({
  extends: true,
  plugins: [storybookTest({ configDir })],
  test: {
    name: `stories (${colorScheme})`,
    browser: {
      enabled: true,
      headless: true,
      provider: playwright({ contextOptions: { colorScheme } }),
      instances: [{ browser: 'chromium' as const }],
    },
  },
});

export default defineConfig({
  test: {
    projects: [storyProject('light'), storyProject('dark')],
  },
});
