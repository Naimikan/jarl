/**
 * Color math shared by `generate-palette.ts` and `check-contrast.ts`: WCAG 2.2 contrast, OKLCH to sRGB,
 * and the contrast against `white` that each step of the palette must have.
 */

export const BRAND = '#3260ff';
export const WHITE = '#fcfcfd';
export const BLACK = '#0d0f16';

export const STEPS = [
  '50',
  '100',
  '200',
  '300',
  '400',
  '500',
  '600',
  '700',
  '800',
  '900',
  '950',
] as const;

export type Step = (typeof STEPS)[number];

const channels = (hex: string) => {
  const n = Number.parseInt(hex.slice(1), 16);

  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((value) => value / 255) as [
    number,
    number,
    number,
  ];
};

const luminance = (hex: string) => {
  const [r, g, b] = channels(hex).map((channel) =>
    channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  ) as [number, number, number];

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export const contrast = (a: string, b: string) => {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];

  return (lighter + 0.05) / (darker + 0.05);
};

/**
 * Contrast against white per step, the same for every hue. 400 is the last step that reads as text on
 * black (about 5.6:1) and 500, the brand color, the first one that reads as text on white.
 */
export const CONTRAST_TARGETS: Record<Step, number> = {
  50: 1.06,
  100: 1.17,
  200: 1.45,
  300: 2.05,
  400: 3.3,
  500: contrast(BRAND, WHITE),
  600: 7,
  700: 10,
  800: 13.3,
  900: 15.8,
  950: 17.3,
};

/** How far a generated step may drift from its target, as a share of it (rounding to 8-bit hex). */
export const CONTRAST_TOLERANCE = 0.02;

const toLinearRgb = (lightness: number, chroma: number, hue: number) => {
  const a = chroma * Math.cos((hue * Math.PI) / 180);
  const b = chroma * Math.sin((hue * Math.PI) / 180);

  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;

  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
};

const inGamut = (lightness: number, chroma: number, hue: number) =>
  toLinearRgb(lightness, chroma, hue).every((value) => value >= -1e-4 && value <= 1 + 1e-4);

/** An OKLCH color as hex, with its chroma reduced until it fits in sRGB. */
export const fromOklch = (lightness: number, chroma: number, hue: number) => {
  let fitted = chroma;

  if (!inGamut(lightness, chroma, hue)) {
    let low = 0;
    let high = chroma;

    for (let i = 0; i < 30; i += 1) {
      const middle = (low + high) / 2;

      if (inGamut(lightness, middle, hue)) {
        low = middle;
      } else {
        high = middle;
      }
    }

    fitted = low;
  }

  return `#${toLinearRgb(lightness, fitted, hue)
    .map((value) => {
      const linear = Math.min(1, Math.max(0, value));
      const srgb = linear <= 0.0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - 0.055;

      return Math.round(srgb * 255)
        .toString(16)
        .padStart(2, '0');
    })
    .join('')}`;
};
