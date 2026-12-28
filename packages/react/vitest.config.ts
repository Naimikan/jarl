import { globSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { playwright } from '@vitest/browser-playwright';
import { configDefaults, defineConfig, defineProject, mergeConfig } from 'vitest/config';

import { reactConfig } from '@jarl-ui/vitest-config';

// The theme's component styles, for the contract test and the browser
// tests. Read here because `src` has no Node types and
// Vitest returns CSS imports empty, even with `?raw`. Read once: restart watch mode after editing them.
const themeComponents = fileURLToPath(new URL('../theme/src/components/', import.meta.url));
const themeStyles = Object.fromEntries(
  globSync('*/styles.css', { cwd: themeComponents }).map((file) => [
    dirname(file),
    readFileSync(`${themeComponents}/${file}`, 'utf8'),
  ]),
);

const BROWSER_TESTS = 'src/**/*.browser.test.tsx';

export default defineConfig(({ mode }) => ({
  test: {
    coverage: reactConfig.test?.coverage,
    projects: [
      mergeConfig(
        reactConfig,
        defineProject({
          test: {
            name: 'unit',
            exclude: [...configDefaults.exclude, BROWSER_TESTS],
            provide: { themeStyles },
            setupFiles: ['./vitest.setup.ts'],
          },
        }),
      ),
      // What happy-dom does not have: layout, the top layer, and real keys, mouse and touch.
      {
        plugins: reactConfig.plugins,
        resolve: reactConfig.resolve,
        // Vite would find them halfway through the tests, and reload the page.
        optimizeDeps: { include: ['react-dom/client', 'react-dom/server'] },
        test: {
          name: 'browser',
          include: [BROWSER_TESTS],
          globals: true,
          provide: { themeStyles },
          setupFiles: ['./vitest.setup.ts', './vitest.browser.setup.ts'],
          browser: {
            enabled: true,
            headless: true,
            screenshotFailures: false,
            viewport: { width: 800, height: 600 },
            provider: playwright({
              contextOptions: { hasTouch: true },
              // Headless Chromium hides the scrollbars, whose room `lockScroll` has to keep.
              launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] },
            }),
            // Firefox and WebKit apart (`test:other-browsers`), so `pnpm test` only needs Chromium.
            instances:
              mode === 'other-browsers'
                ? [{ browser: 'firefox' }, { browser: 'webkit' }]
                : [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
}));
