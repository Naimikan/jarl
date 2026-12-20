import react from '@vitejs/plugin-react';
import { defineConfig, mergeConfig } from 'vitest/config';

export const baseConfig = defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'happy-dom',
    // happy-dom 21 refuses to load iframes by default and logs an error for every one a test adds
    // (tests use `about:blank` iframes; nothing is fetched).
    environmentOptions: {
      // biome-ignore lint/style/useNamingConvention: Vitest's option name.
      happyDOM: { settings: { enableIframePageLoading: true } },
    },
    globals: true,
    include: ['src/**/*.{test,spec}.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.{test,spec}.ts', 'src/**/index.ts'],
    },
  },
});

export const reactConfig = mergeConfig(
  baseConfig,
  defineConfig({
    plugins: [react()],
    test: {
      include: ['src/**/*.{test,spec}.{ts,tsx}'],
      coverage: {
        include: ['src/**/*.{ts,tsx}'],
        exclude: ['src/**/*.{test,spec}.{ts,tsx}', 'src/**/index.ts'],
      },
    },
  }),
);
