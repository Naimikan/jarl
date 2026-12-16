import react from '@vitejs/plugin-react';
import preserveDirectives from 'rollup-plugin-preserve-directives';
import { defineConfig, type Plugin } from 'vite';
import dts from 'vite-plugin-dts';
import { libInjectCss } from 'vite-plugin-lib-inject-css';

interface ReactLibConfigOptions {
  entry?: string | string[];
  externalDeps?: string[];
}

interface LibConfigOptions {
  entry?: string | string[];
  externalDeps?: string[];
  plugins?: Plugin[];
}

export function createReactLibConfig({
  entry = 'src/index.ts',
  externalDeps = [],
}: ReactLibConfigOptions = {}) {
  return defineConfig({
    plugins: [
      react(),
      libInjectCss(),
      dts({
        include: ['src'],
        exclude: ['src/**/*.{test,spec}.{ts,tsx}'],
      }),
    ],
    build: {
      lib: { entry, formats: ['es'] },
      rollupOptions: {
        external: [/^react(-dom)?(\/.*)?$/, ...externalDeps],
        plugins: [preserveDirectives()],
        output: {
          preserveModules: true,
          preserveModulesRoot: 'src',
          entryFileNames: '[name].js',
        },
      },
    },
  });
}

export function createLibConfig({
  entry = 'src/index.ts',
  externalDeps = [],
  plugins = [],
}: LibConfigOptions = {}) {
  return defineConfig({
    plugins: [
      dts({
        include: ['src'],
        exclude: ['src/**/*.{test,spec}.{ts,tsx}'],
      }),
      ...plugins,
    ],
    build: {
      lib: {
        entry,
        formats: ['es', 'cjs'],
        fileName: (format) => `index.${format === 'es' ? 'js' : 'cjs'}`,
      },
      rollupOptions: {
        external: [...externalDeps],
      },
    },
  });
}
