export const palette = {
  white: '#fcfcfd',
  black: '#0d0f16',
  gray: {
    50: '#f6f7f8',
    100: '#ebecef',
    200: '#d4d6dd',
    300: '#b0b3bf',
    400: '#898e9f',
    500: '#6a6f81',
    600: '#525666',
    700: '#3d404d',
    800: '#282b34',
    900: '#181a20',
    950: '#0f1015',
  },
  blue: {
    50: '#eef1fc',
    100: '#d8dff9',
    200: '#aabbf3',
    300: '#6e8bed',
    400: '#2c52d4',
    500: '#1034a6',
    600: '#0c2883',
    700: '#091f67',
    800: '#07174b',
    900: '#050e2e',
    950: '#03091c',
  },
  cyan: {
    50: '#eefafb',
    100: '#d4f3f7',
    200: '#a4e7ef',
    300: '#65d9e6',
    400: '#1fcde0',
    500: '#0e8a9a',
    600: '#11737e',
    700: '#0d565e',
    800: '#0a3d43',
    900: '#062528',
    950: '#04181a',
  },
  red: {
    50: '#fef2f1',
    100: '#fbd8d5',
    200: '#f5a9a3',
    300: '#ee7168',
    400: '#dc3525',
    500: '#c12115',
    600: '#931910',
    700: '#6e130c',
    800: '#4e0e09',
    900: '#320906',
    950: '#200604',
  },
  orange: {
    50: '#fef7f1',
    100: '#fbe7d5',
    200: '#f7c9a1',
    300: '#f4a966',
    400: '#f28b31',
    500: '#e4710c',
    600: '#ae5609',
    700: '#834107',
    800: '#5b2e06',
    900: '#391d04',
    950: '#211103',
  },
  green: {
    50: '#effbf3',
    100: '#d5f6e1',
    200: '#a5eec0',
    300: '#70e69b',
    400: '#33db71',
    500: '#1ba74e',
    600: '#14803c',
    700: '#0f622d',
    800: '#0b4621',
    900: '#082b15',
    950: '#051a0d',
  },
  purple: {
    50: '#f7f3fc',
    100: '#e8d9f7',
    200: '#cca9ef',
    300: '#ab70e6',
    400: '#8731dd',
    500: '#6619b3',
    600: '#4f138b',
    700: '#3b0d68',
    800: '#290a48',
    900: '#19062d',
    950: '#0f041a',
  },
  pink: {
    50: '#fdf2f5',
    100: '#f9d7e2',
    200: '#f1a7c0',
    300: '#e76e97',
    400: '#df346d',
    500: '#b3194c',
    600: '#8b133b',
    700: '#680d2c',
    800: '#480a1e',
    900: '#2d0613',
    950: '#1b040c',
  },
  yellow: {
    50: '#fefbf1',
    100: '#fbf4d5',
    200: '#f8e6a0',
    300: '#f5d866',
    400: '#f4ca25',
    500: '#b89200',
    600: '#a58609',
    700: '#796206',
    800: '#514205',
    900: '#342b04',
    950: '#1c1702',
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
  'text-disabled': { light: 'gray-500', dark: 'gray-400' },
  border: { light: 'gray-200', dark: 'gray-700' },
  'border-control': { light: 'gray-600', dark: 'gray-300' },
  focus: { light: 'gray-950', dark: 'gray-100' },
  inverse: { light: 'gray-900', dark: 'gray-100' },
  'inverse-hover': { light: 'gray-800', dark: 'gray-200' },
  'inverse-active': { light: 'gray-700', dark: 'gray-300' },
  'on-inverse': { light: 'white', dark: 'black' },
  danger: { light: 'red-500', dark: 'red-300' },
  // A dark page needs a denser backdrop for the dimming to show.
  backdrop: { light: 'black', dark: 'black', opacity: { light: 40, dark: 60 } },
};
