export const palette = {
  white: '#fcfcfd',
  black: '#0d0f16',
  gray: {
    50: '#f5f5f7',
    100: '#eaebf0',
    200: '#d3d6df',
    300: '#b0b4c4',
    400: '#868c9e',
    500: '#3c4151',
    600: '#313442',
    700: '#282b36',
    800: '#21232c',
    900: '#1b1d23',
    950: '#17191c',
  },
  blue: {
    50: '#f1f5ff',
    100: '#e2ebff',
    200: '#c3d7ff',
    300: '#92b5ff',
    400: '#5486fd',
    500: '#1034a6',
    600: '#0c2a87',
    700: '#0b246e',
    800: '#0b1f56',
    900: '#0d1c3f',
    950: '#0e182e',
  },
  cyan: {
    50: '#eff7f9',
    100: '#d9f0f3',
    200: '#abdfe6',
    300: '#5ec3d1',
    400: '#009aaa',
    500: '#004850',
    600: '#003c42',
    700: '#003137',
    800: '#00292d',
    900: '#002126',
    950: '#041c1f',
  },
  red: {
    50: '#fff3f0',
    100: '#ffe5e1',
    200: '#ffcac1',
    300: '#ff998b',
    400: '#f55444',
    500: '#880001',
    600: '#710001',
    700: '#5f0000',
    800: '#500201',
    900: '#3c0c08',
    950: '#2c0f0b',
  },
  orange: {
    50: '#fdf3ed',
    100: '#ffe7d7',
    200: '#ffcba9',
    300: '#fb9f5e',
    400: '#d87000',
    500: '#683300',
    600: '#562800',
    700: '#482100',
    800: '#3d1b00',
    900: '#341500',
    950: '#271304',
  },
  green: {
    50: '#eff7f0',
    100: '#dbf1de',
    200: '#afe2b9',
    300: '#6bc881',
    400: '#05a14a',
    500: '#004d1f',
    600: '#003e18',
    700: '#003313',
    800: '#002b0e',
    900: '#00230a',
    950: '#071d0c',
  },
  purple: {
    50: '#f7f3ff',
    100: '#efe7ff',
    200: '#dfcfff',
    300: '#c7a4ff',
    400: '#ab6aff',
    500: '#6100a7',
    600: '#4f018b',
    700: '#400970',
    800: '#330f58',
    900: '#271240',
    950: '#1e132f',
  },
  pink: {
    50: '#fff3f5',
    100: '#ffe5ea',
    200: '#ffc7d2',
    300: '#ff96ae',
    400: '#ed5581',
    500: '#85003a',
    600: '#6f002e',
    700: '#5d0026',
    800: '#4c031f',
    900: '#3a0d1a',
    950: '#2b0f16',
  },
  yellow: {
    50: '#f8f6ec',
    100: '#f3ebd4',
    200: '#e6d5a0',
    300: '#d1b249',
    400: '#a78900',
    500: '#4f4000',
    600: '#413300',
    700: '#362a00',
    800: '#2c2300',
    900: '#251d00',
    950: '#1e1801',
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
  // The palette has no step between 400 and 500 (the brand blue), so disabled text in light mode is
  // 500: still lighter than the text, and 4.5:1 on its fill.
  'text-disabled': { light: 'gray-500', dark: 'gray-400' },
  // Less contrast than border-control, so a disabled box does not look more present than an enabled
  // one.
  'border-disabled': { light: 'gray-400', dark: 'gray-400' },
  border: { light: 'gray-200', dark: 'gray-600' },
  'border-control': { light: 'gray-500', dark: 'gray-300' },
  focus: { light: 'gray-950', dark: 'gray-100' },
  inverse: { light: 'gray-900', dark: 'gray-100' },
  'inverse-hover': { light: 'gray-700', dark: 'gray-200' },
  'inverse-active': { light: 'gray-600', dark: 'gray-300' },
  'on-inverse': { light: 'white', dark: 'black' },
  danger: { light: 'red-500', dark: 'red-300' },
  // A dark page needs a denser backdrop for the dimming to show.
  backdrop: { light: 'black', dark: 'black', opacity: { light: 40, dark: 60 } },
};
