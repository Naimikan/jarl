import { defineConfig, devices } from '@playwright/test';

import { MANY_RELEASES_PORT, MANY_RELEASES_URL } from './tests/many-releases';

const PORT = 4173;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    ...devices['Desktop Chrome'],
    // biome-ignore lint/style/useNamingConvention: the name of Playwright's option.
    baseURL: `http://127.0.0.1:${PORT}/jarl/`,
    // No smooth scroll or transitions to wait for.
    contextOptions: { reducedMotion: 'reduce' },
    // CI uploads it. With screenshots and snapshots, the focus tests take three times as long.
    trace: process.env.CI
      ? { mode: 'retain-on-failure', screenshots: false, snapshots: false }
      : 'off',
  },
  webServer: [
    {
      command: 'node tests/server.mjs',
      env: { PORT: String(PORT) },
      url: `http://127.0.0.1:${PORT}/jarl/`,
    },
    {
      command: 'node tests/server.mjs',
      env: { OUT: '../.next/many-releases', PORT: String(MANY_RELEASES_PORT) },
      url: `${MANY_RELEASES_URL}docs/releases/`,
    },
  ],
});
