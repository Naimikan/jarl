import { globSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, mergeConfig } from 'vitest/config';

import { reactConfig } from '@jarl/vitest-config';

// The theme's component styles, for the contract test. Read here because `src` has no Node types and
// Vitest returns CSS imports empty, even with `?raw`. Read once: restart watch mode after editing them.
const themeComponents = fileURLToPath(new URL('../theme/src/components/', import.meta.url));
const themeStyles = Object.fromEntries(
  globSync('*/styles.css', { cwd: themeComponents }).map((file) => [
    dirname(file),
    readFileSync(`${themeComponents}/${file}`, 'utf8'),
  ]),
);

export default mergeConfig(
  reactConfig,
  defineConfig({ test: { provide: { themeStyles }, setupFiles: ['./vitest.setup.ts'] } }),
);
