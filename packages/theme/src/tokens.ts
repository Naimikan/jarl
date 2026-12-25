export const palette = {
  white: '#fcfcfd',
  black: '#0d0f16',
  gray: {
    50: '#f4f5f8',
    100: '#e8eaf0',
    200: '#cfd3de',
    300: '#acb3c3',
    400: '#838c9e',
    500: '#687082',
    600: '#505767',
    700: '#3b414d',
    800: '#292e37',
    900: '#1e2027',
    950: '#17191c',
  },
  blue: {
    50: '#f1f5ff',
    100: '#e1eaff',
    200: '#c1d4ff',
    300: '#90b1ff',
    400: '#5885ff',
    500: '#3260ff',
    600: '#1f43dd',
    700: '#1531ab',
    800: '#0c217e',
    900: '#0a1b56',
    950: '#09153a',
  },
  cyan: {
    50: '#e6f9fd',
    100: '#c4f3fe',
    200: '#7de2f9',
    300: '#00c4e3',
    400: '#0099b2',
    500: '#007b90',
    600: '#006171',
    700: '#004855',
    800: '#00333d',
    900: '#00252c',
    950: '#001b22',
  },
  red: {
    50: '#fff3f1',
    100: '#ffe5e1',
    200: '#ffc6bf',
    300: '#ff968b',
    400: '#ff4741',
    500: '#e30019',
    600: '#b40011',
    700: '#87000a',
    800: '#630005',
    900: '#4a0003',
    950: '#350706',
  },
  orange: {
    50: '#fff4ee',
    100: '#ffe5d9',
    200: '#ffc8ad',
    300: '#ff9963',
    400: '#e46700',
    500: '#b95100',
    600: '#923f00',
    700: '#6e2e00',
    800: '#501f00',
    900: '#3b1500',
    950: '#2e0f00',
  },
  green: {
    50: '#eaf9ec',
    100: '#cdf4d4',
    200: '#94e6a6',
    300: '#2ccc66',
    400: '#00a24a',
    500: '#00823a',
    600: '#00662c',
    700: '#004c1f',
    800: '#003614',
    900: '#00280c',
    950: '#001d08',
  },
  purple: {
    50: '#f9f3ff',
    100: '#f2e5ff',
    200: '#e4c9ff',
    300: '#d29dff',
    400: '#bc5fff',
    500: '#ad03ff',
    600: '#8900ca',
    700: '#67009b',
    800: '#4b0072',
    900: '#360552',
    950: '#250b38',
  },
  pink: {
    50: '#fff2f5',
    100: '#ffe4ea',
    200: '#ffc4d3',
    300: '#ff91b1',
    400: '#ff398a',
    500: '#dc006f',
    600: '#ad0056',
    700: '#840040',
    800: '#61002d',
    900: '#470020',
    950: '#330618',
  },
  yellow: {
    50: '#fcf5e5',
    100: '#fce8c1',
    200: '#f5cf7d',
    300: '#e2aa00',
    400: '#b18400',
    500: '#8f6b00',
    600: '#705300',
    700: '#543e00',
    800: '#3d2b00',
    900: '#2c1f00',
    950: '#221600',
  },
} as const;

export type JarlPalette = typeof palette;

type PaletteName = Exclude<keyof JarlPalette, 'white' | 'black'>;

/** A color of the palette: `white`, `black` or `<palette>-<shade>`, such as `gray-950`. */
export type PaletteColor = 'white' | 'black' | `${PaletteName}-${keyof JarlPalette['gray']}`;

export type SemanticColorName =
  | 'text'
  | 'surface'
  | 'surface-hover'
  | 'surface-active'
  | 'surface-disabled'
  | 'surface-floating'
  | 'text-disabled'
  | 'border-disabled'
  | 'border'
  | 'border-control'
  | 'focus'
  | 'inverse'
  | 'inverse-hover'
  | 'inverse-active'
  | 'on-inverse'
  | 'danger'
  | 'backdrop';

export interface SemanticColor {
  /** The palette color in dark mode. */
  dark: PaletteColor;
  /** The palette color in light mode. */
  light: PaletteColor;
  /**
   * Opacity, from 0 to 100: one value for both modes, or one per mode. Opaque when left out.
   */
  opacity?: number | { dark: number; light: number };
}

/**
 * Colors by role, built as `--jarl-color-<name>` with `light-dark()`. Components take their colors
 * from these, so changing one changes every component that plays that role.
 */
export const semanticColors: Record<SemanticColorName, SemanticColor> = {
  text: { light: 'gray-950', dark: 'gray-100' },
  surface: { light: 'white', dark: 'black' },
  'surface-hover': { light: 'gray-50', dark: 'gray-900' },
  'surface-active': { light: 'gray-100', dark: 'gray-800' },
  // Disabled controls get their own colors instead of an opacity, so their text stays at 4.5:1.
  'surface-disabled': { light: 'gray-50', dark: 'gray-900' },
  // A shadow barely shows on a dark page, so what floats is lighter than the page there.
  'surface-floating': { light: 'white', dark: 'gray-900' },
  'text-disabled': { light: 'gray-500', dark: 'gray-400' },
  // Less contrast than border-control, so a disabled box does not look more present than an enabled
  // one.
  'border-disabled': { light: 'gray-400', dark: 'gray-400' },
  border: { light: 'gray-200', dark: 'gray-700' },
  'border-control': { light: 'gray-500', dark: 'gray-300' },
  focus: { light: 'gray-950', dark: 'gray-100' },
  inverse: { light: 'gray-900', dark: 'gray-100' },
  'inverse-hover': { light: 'gray-800', dark: 'gray-200' },
  'inverse-active': { light: 'gray-700', dark: 'gray-300' },
  'on-inverse': { light: 'white', dark: 'black' },
  danger: { light: 'red-500', dark: 'red-300' },
  // A dark page needs a denser backdrop for the dimming to show.
  backdrop: { light: 'black', dark: 'black', opacity: { light: 40, dark: 60 } },
};

/** Shadows by role, built as `--jarl-shadow-<name>`. */
export const shadows = {
  // In light mode, the palette's black.
  floating:
    '0 1px 2px light-dark(rgb(13 15 22 / 0.08), rgb(0 0 0 / 0.5)), 0 8px 24px light-dark(rgb(13 15 22 / 0.14), rgb(0 0 0 / 0.6))',
} as const;
