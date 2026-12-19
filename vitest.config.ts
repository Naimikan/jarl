import { defineConfig } from 'vitest/config';

// Runs every package's own Vitest config from the root (and lets editors find the tests). Each package
// still runs on its own with `pnpm --filter <package> test`.
export default defineConfig({
  test: {
    projects: ['packages/*/vitest.config.ts'],
  },
});
