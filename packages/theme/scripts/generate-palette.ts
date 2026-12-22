/**
 * Generates the palette in `src/tokens.ts` from the brand color, `blue-500` (#1034a6, lapis lazuli).
 *
 * Every step has the same WCAG contrast against `white` in every hue, so a step plays the same role
 * whatever the color: swapping `blue-500` for `green-500` keeps the contrast. Step 500 takes the
 * contrast of the brand color, which stays exact. Each hue keeps its OKLCH hue and chroma; only the
 * lightness is solved, and the chroma is reduced where the color would fall outside sRGB.
 *
 * Run it with `pnpm generate:palette`, then `pnpm lint:fix` and `pnpm check:contrast`.
 */
import { readFileSync, writeFileSync } from 'node:fs';

import {
  BLACK,
  BRAND,
  CONTRAST_TARGETS,
  contrast,
  fromOklch,
  STEPS,
  type Step,
  WHITE,
} from './palette-math.ts';

/** OKLCH hue and the chroma at step 500, per palette. */
const SEEDS = {
  gray: { hue: 273, chroma: 0.029 },
  blue: { hue: 264.7, chroma: 0.186 },
  cyan: { hue: 207, chroma: 0.12 },
  red: { hue: 29, chroma: 0.2 },
  orange: { hue: 55, chroma: 0.17 },
  green: { hue: 150, chroma: 0.17 },
  purple: { hue: 301, chroma: 0.22 },
  pink: { hue: 6, chroma: 0.19 },
  yellow: { hue: 93, chroma: 0.16 },
} as const;

/** Chroma per step, as a share of the chroma at 500: tints and deep shades are less saturated. */
const CHROMA_CURVE: Record<Step, number> = {
  50: 0.08,
  100: 0.2,
  200: 0.45,
  300: 0.8,
  400: 1,
  500: 1,
  600: 0.85,
  700: 0.7,
  800: 0.55,
  900: 0.38,
  950: 0.25,
};

/** The lightness that gives `target` against white, by bisection: contrast falls as lightness rises. */
const solve = (target: number, chroma: number, hue: number) => {
  let low = 0;
  let high = 1;

  for (let i = 0; i < 40; i += 1) {
    const middle = (low + high) / 2;

    if (contrast(fromOklch(middle, chroma, hue), WHITE) > target) {
      low = middle;
    } else {
      high = middle;
    }
  }

  return fromOklch((low + high) / 2, chroma, hue);
};

const lines = ['export const palette = {', `  white: '${WHITE}',`, `  black: '${BLACK}',`];

for (const [name, { hue, chroma }] of Object.entries(SEEDS)) {
  lines.push(`  ${name}: {`);

  for (const step of STEPS) {
    const hex =
      name === 'blue' && step === '500'
        ? BRAND
        : solve(CONTRAST_TARGETS[step], chroma * CHROMA_CURVE[step], hue);

    lines.push(`    ${step}: '${hex}',`);
  }

  lines.push('  },');
}

lines.push('} as const;');

const file = new URL('../src/tokens.ts', import.meta.url);
const source = readFileSync(file, 'utf8');
const block = /export const palette = \{[\s\S]*?\n\} as const;/;

if (!block.test(source)) {
  throw new Error('Cannot find the palette in src/tokens.ts');
}

writeFileSync(file, source.replace(block, lines.join('\n')));
console.log('Palette written to src/tokens.ts');
