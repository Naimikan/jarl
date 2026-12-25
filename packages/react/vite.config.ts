import { createReactLibConfig } from '@jarl-ui/vite-config';

import pkg from './package.json' with { type: 'json' };

const entry = [
  ...new Set(
    Object.values(pkg.exports)
      .filter((v): v is { types: string; default: string } => typeof v === 'object')
      .map((v) => v.default.replace(/^\.\/dist\//, 'src/').replace(/\.js$/, '.ts')),
  ),
];

export default createReactLibConfig({ entry });
