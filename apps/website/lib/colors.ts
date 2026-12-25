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

export const DEFAULT_STEP = '500';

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

/**
 * What a ratio allows: AAA from 7:1 and AA from 4.5:1 for normal-size text, and from 3:1 large text and
 * non-text elements such as borders and icons (WCAG 2.2, 1.4.3 and 1.4.11).
 */
export const contrastLevel = (ratio: number) => {
  if (ratio >= 7) {
    return 'AAA';
  }

  if (ratio >= 4.5) {
    return 'AA';
  }

  return ratio >= 3 ? 'UI only' : 'Fill only';
};

/** `white` or `black`, whichever reads better on the given color. */
export const readableOn = (hex: string): Shade =>
  (contrastRatio(hex, palette.white) >= contrastRatio(hex, palette.black)
    ? BASE_COLORS[0]
    : BASE_COLORS[1]) as Shade;
