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
