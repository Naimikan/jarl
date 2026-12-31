import 'server-only';

import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

import { isProduction } from '@/constants';

/** One entry of `.size-limit.mjs`, measured. */
export interface PackageSize {
  name: string;
  /** Bytes, compressed with brotli. */
  size: number;
}

// Next runs the build and the dev server from `apps/website`.
const root = join(process.cwd(), '..', '..');

let sizes: PackageSize[] | null | undefined;

/**
 * The sizes `pnpm size` checks in CI, measured from the built packages. In `next dev`, `null` when they
 * cannot be measured (the packages are not built yet); in a production build, an error.
 */
export const getPackageSizes = (): PackageSize[] | null => {
  if (sizes !== undefined) {
    return sizes;
  }

  let output = '';
  let problem = '';

  try {
    output = execFileSync(
      process.execPath,
      [join(root, 'node_modules', 'size-limit', 'bin.js'), '--json'],
      { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
  } catch (error) {
    // size-limit exits with an error when an entry is over its limit, and still prints every size.
    const { stderr, stdout } = error as { stderr?: string; stdout?: string };
    output = stdout ?? '';
    problem = stderr ?? '';
  }

  try {
    const result: unknown = JSON.parse(output);

    if (!Array.isArray(result)) {
      throw new Error(JSON.stringify(result));
    }

    sizes = (result as PackageSize[]).map(({ name, size }) => ({ name, size }));
  } catch (error) {
    if (isProduction) {
      throw new Error(`size-limit could not measure the packages: ${problem || error}`);
    }

    sizes = null;
  }

  return sizes;
};

/** `672 B`, `4.4 kB`: kilobytes of 1000 bytes, with one decimal, as the limits in `.size-limit.mjs`. */
export const formatSize = (bytes: number) =>
  bytes < 1000 ? `${bytes} B` : `${(bytes / 1000).toFixed(1)} kB`;

/**
 * What a page about an entry point of `@jarl-ui/react` says it weighs: the export the page is named after when
 * `.size-limit.mjs` measures it alone, as `useFloating`, or the whole entry point.
 */
export const getPageSize = (entry: string, name: string) => {
  const path = `@jarl-ui/react/${entry}`;
  const sizes = getPackageSizes();
  const found =
    sizes?.find((each) => each.name === `${path}: { ${name} }`) ??
    sizes?.find((each) => each.name === path);

  if (sizes && !found) {
    throw new Error(`No size for ${path} in .size-limit.mjs.`);
  }

  // `next dev` may not have it.
  return found && formatSize(found.size);
};

/**
 * What each entry point of `packageName` costs. Entries that only check tree-shaking (`{ Button } from the
 * root entry`) are left out. `null` when `getPackageSizes` cannot measure them.
 */
export const listPackageSizes = (packageName: string) => {
  const rows = getPackageSizes()
    ?.filter(
      ({ name }) =>
        name === packageName ||
        name.startsWith(`${packageName}/`) ||
        name.startsWith(`${packageName}: `),
    )
    .filter(({ name }) => !name.includes(': {'))
    .map(({ name, size }) => {
      const [entry = name, note] = name.split(': ');

      return { entry, name, note, size: formatSize(size) };
    });

  if (rows?.length === 0) {
    throw new Error(`No sizes for ${packageName} in .size-limit.mjs.`);
  }

  return rows ?? null;
};
