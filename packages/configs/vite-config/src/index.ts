import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import react from '@vitejs/plugin-react';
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

// JSDoc lives in the declaration files, where editors read it. Keep the annotations
// (`@__PURE__`), which consumers' bundlers need to tree-shake.
const OUTPUT_COMMENTS = { comments: { legal: true, annotation: true, jsdoc: false } } as const;

const SOURCE_EXTENSIONS = ['.ts', '.tsx'];
const RELATIVE_SPECIFIER = /(\bfrom\s+|\bimport\s*\(\s*)(['"])(\.{1,2}\/[^'"]+)\2/g;
const BARE_SPECIFIER = /(?:\bfrom\s+|\bimport\s*\(\s*)(['"])([^'".][^'"]*)\1/g;

/**
 * The packages the output may import: the package's peer dependencies. Runtime dependencies fail the
 * build, because the published packages promise none.
 */
const readAllowedPackages = (root: string) => {
  const {
    name,
    dependencies = {},
    peerDependencies = {},
  } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as {
    name: string;
    dependencies?: Record<string, string>;
    peerDependencies?: Record<string, string>;
  };
  const runtime = Object.keys(dependencies);

  if (runtime.length > 0) {
    throw new Error(`${name} must have no runtime dependencies, and it has ${runtime.join(', ')}.`);
  }

  return new Set(Object.keys(peerDependencies));
};

/** `react/jsx-runtime` → `react`, `@scope/name/sub` → `@scope/name`. */
const packageName = (specifier: string) =>
  specifier
    .split('/')
    .slice(0, specifier.startsWith('@') ? 2 : 1)
    .join('/');

const notAllowedMessage = (file: string, specifier: string) =>
  `${file} imports "${specifier}", which is neither a relative path nor a peer dependency of the ` +
  'package. A source alias (`@/...`) that was not rewritten ends up like this.';

/**
 * Fails the build when the JavaScript output imports something that is not one of the package's peer
 * dependencies, such as a source alias the bundler did not resolve: consumers could not load it.
 */
const checkOutputImports = (allowed: Set<string>): Plugin => ({
  name: 'jarl:check-output-imports',
  generateBundle(_options, bundle) {
    for (const output of Object.values(bundle)) {
      if (output.type !== 'chunk') {
        continue;
      }

      for (const specifier of [...output.imports, ...output.dynamicImports]) {
        if (!(specifier in bundle || allowed.has(packageName(specifier)))) {
          this.error(notAllowedMessage(output.fileName, specifier));
        }
      }
    }
  },
});

/**
 * TypeScript writes relative imports in declaration files as they are in the source, without an
 * extension (`./components/button`). Consumers with `moduleResolution: node16 | nodenext` cannot
 * resolve those, so they would get no types. This rewrites each one to the file it points to
 * (`./components/button/index.js`), the same path the JavaScript output uses.
 */
const addDeclarationExtensions = (root: string) => {
  const srcDir = resolve(root, 'src');
  const outDir = resolve(root, 'dist');
  const allowed = readAllowedPackages(root);

  return (filePath: string, content: string) => {
    for (const [, , specifier = ''] of content.matchAll(BARE_SPECIFIER)) {
      if (!allowed.has(packageName(specifier))) {
        throw new Error(notAllowedMessage(filePath, specifier));
      }
    }

    // The declaration's directory in `src`, where its imports resolve.
    const sourceDir = join(srcDir, relative(outDir, dirname(filePath)));

    const rewritten = content.replace(RELATIVE_SPECIFIER, (match, prefix, quote, specifier) => {
      if (/\.(js|json|css)$/.test(specifier)) {
        return match;
      }

      const target = resolve(sourceDir, specifier);

      if (SOURCE_EXTENSIONS.some((extension) => existsSync(`${target}${extension}`))) {
        return `${prefix}${quote}${specifier}.js${quote}`;
      }

      if (SOURCE_EXTENSIONS.some((extension) => existsSync(join(target, `index${extension}`)))) {
        return `${prefix}${quote}${specifier}/index.js${quote}`;
      }

      throw new Error(`Cannot resolve "${specifier}" in the declarations of ${filePath}`);
    });

    return { content: rewritten };
  };
};

const declarations = (root: string) =>
  dts({
    include: ['src'],
    // Test files, and the helpers they share (`*.test-utils.ts`), are not part of the package.
    exclude: ['src/**/*.{test,spec}.{ts,tsx}', 'src/**/*.test-utils.{ts,tsx}'],
    beforeWriteFile: addDeclarationExtensions(root),
  });

/**
 * A React component library: ES modules only, one file per source module so consumers bundle only
 * what they import, `'use client'` kept (Rolldown preserves directives per module), React left to
 * the consumer.
 */
export function createReactLibConfig({
  entry = 'src/index.ts',
  externalDeps = [],
}: ReactLibConfigOptions = {}) {
  const root = process.cwd();

  return defineConfig({
    plugins: [
      react(),
      libInjectCss(),
      declarations(root),
      checkOutputImports(readAllowedPackages(root)),
    ],
    resolve: { tsconfigPaths: true },
    build: {
      lib: { entry, formats: ['es'] },
      // Readable output: the consumer's bundler minifies, and their stack traces keep our names.
      minify: false,
      rolldownOptions: {
        external: [/^react(-dom)?(\/.*)?$/, ...externalDeps],
        // No `// src/...` comment at the start of each module.
        experimental: { attachDebugInfo: 'none' },
        output: {
          preserveModules: true,
          preserveModulesRoot: 'src',
          entryFileNames: '[name].js',
          ...OUTPUT_COMMENTS,
        },
      },
    },
  });
}

/** A plain TypeScript library: ES modules only, a single entry. */
export function createLibConfig({
  entry = 'src/index.ts',
  externalDeps = [],
  plugins = [],
}: LibConfigOptions = {}) {
  const root = process.cwd();

  return defineConfig({
    plugins: [declarations(root), checkOutputImports(readAllowedPackages(root)), ...plugins],
    build: {
      lib: { entry, formats: ['es'], fileName: 'index' },
      minify: false,
      rolldownOptions: {
        external: [...externalDeps],
        experimental: { attachDebugInfo: 'none' },
        output: OUTPUT_COMMENTS,
      },
    },
  });
}
