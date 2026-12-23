import type { NumberSymbols } from './getNumberSymbols';

const SIGNS = new Set(['-', '+', '\u2212']);
// Apostrophes group digits in some locales (`de-CH`), in more than one form.
const APOSTROPHES = ["'", '\u2018', '\u2019', '\u02bc'];

/**
 * Keeps what a number can hold while it is typed or pasted: digits, a sign at the start, and the
 * separators `parseNumber` reads (`.`, `,` and those of the locale).
 */
export const sanitizeNumber = (text: string, symbols: NumberSymbols): string => {
  const allowed = new Set([
    '.',
    ',',
    symbols.decimal,
    symbols.group,
    ...symbols.digits,
    ...APOSTROPHES,
  ]);

  // A locale that groups with a space (`fr`) gets a plain space from the keyboard.
  if (symbols.group.trim() === '') {
    allowed.add(' ');
  }

  let result = '';

  for (const char of text) {
    if ((char >= '0' && char <= '9') || allowed.has(char)) {
      result += char;
    } else if ((SIGNS.has(char) || char === symbols.minus) && result === '') {
      result += char;
    }
  }

  return result;
};
