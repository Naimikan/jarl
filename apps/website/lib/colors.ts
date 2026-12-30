/**
 * The theme's color tokens, shaped for the Theme page, and WCAG 2.2 contrast ratios. The formula is the
 * one `packages/theme/scripts/check-contrast.ts` uses.
 */
import { type ButtonColor, palette } from '@jarl-ui/theme';

export type PaletteName = ButtonColor;

export interface Shade {
  /** `--jarl-palette-blue-500`. */
  cssVariable: string;
  hex: string;
  /** `blue-500`. */
  name: string;
  step: string;
}

export interface Palette {
  name: PaletteName;
  shades: Shade[];
}

export const toCssVariable = (name: string) => `--jarl-palette-${name}`;

/** The palettes with every step, in the order of the theme's tokens. */
export const PALETTES: Palette[] = (Object.entries(palette) as [string, unknown][])
  .filter((entry): entry is [PaletteName, Record<string, string>] => typeof entry[1] === 'object')
  .map(([name, steps]) => ({
    name,
    shades: Object.entries(steps).map(([step, hex]) => ({
      name: `${name}-${step}`,
      step,
      hex,
      cssVariable: toCssVariable(`${name}-${step}`),
    })),
  }));

/** `white` and `black`, the page backgrounds of the light and dark modes. */
export const BASE_COLORS: Shade[] = (['white', 'black'] as const).map((name) => ({
  name,
  step: name,
  hex: palette[name],
  cssVariable: toCssVariable(name),
}));

const luminance = (hex: string) => {
  const n = Number.parseInt(hex.slice(1), 16);

  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((value) => {
    const channel = value / 255;

    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export const contrastRatio = (a: string, b: string) => {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];

  return (lighter + 0.05) / (darker + 0.05);
};

/** Cut to two decimals, not rounded: 4.496 is not enough for text, and must not read as 4.50. */
export const formatRatio = (ratio: number) => (Math.floor(ratio * 100) / 100).toFixed(2);

/** What a color can be used for on another one. */
export type ColorUse = 'large' | 'none' | 'text';

/**
 * Text from 4.5:1, and from 3:1 only large text and non-text elements such as icons (WCAG 2.2, 1.4.3 and
 * 1.4.11).
 */
export const getUse = (ratio: number): ColorUse => {
  if (ratio >= 4.5) {
    return 'text';
  }

  return ratio >= 3 ? 'large' : 'none';
};

/** `white` or `black`, whichever reads better on the given color. */
export const readableOn = (hex: string): Shade =>
  (contrastRatio(hex, palette.white) >= contrastRatio(hex, palette.black)
    ? BASE_COLORS[0]
    : BASE_COLORS[1]) as Shade;

/** Every color, by its name: `white`, `black`, `blue-500`... */
export const COLORS: ReadonlyMap<string, Shade> = new Map(
  [...BASE_COLORS, ...PALETTES.flatMap(({ shades }) => shades)].map((shade) => [shade.name, shade]),
);

/** A color of another palette that is only enough for large text on `background`. */
export const getLargeTextExample = (background: Shade): Shade | undefined => {
  // One palette is not enough: no yellow is between 3:1 and 4.5:1 on `blue-700`.
  for (const name of ['yellow', 'red', 'green']) {
    const example = PALETTES.find((each) => each.name === name)?.shades.find(
      ({ hex }) => getUse(contrastRatio(hex, background.hex)) === 'large',
    );

    if (example && !background.name.startsWith(name)) {
      return example;
    }
  }

  return undefined;
};
