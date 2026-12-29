import type { NumberSymbols } from './getNumberSymbols';

const SIGNS = new Set(['-', '+', '\u2212']);
// Apostrophes group digits in some locales (`de-CH`), in more than one form.
const APOSTROPHES = ["'", '\u2018', '\u2019', '\u02bc'];
// What only groups digits: before the first one, it would hide the sign that follows (` -12`).
const LEADING = new RegExp(`^[\\s${APOSTROPHES.join('')}]$`);
// The point of an abbreviation (`12,00 kr.`, `B/. 12.00`) is not a decimal one.
const ABBREVIATION_POINT = /([\p{L}\p{M}/])\./gu;
// The full-width forms of ASCII, which East Asian input methods type (`１２．５`).
const FULL_WIDTH = /[\uff01-\uff5e]/g;
// What was left out between two digits, unless it is a space that groups thousands.
const GROUPING_SPACE = /^\s\d{3}(?!\d)/;

/** The text with the usual characters, and no point but those of a number. */
const normalize = (text: string) =>
  text
    .replace(FULL_WIDTH, (char) => String.fromCharCode(char.charCodeAt(0) - 0xfee0))
    // What a Japanese keyboard types for the period and the minus.
    .replace(/\u3002/g, '.')
    .replace(/\u30fc/g, '-')
    .replace(ABBREVIATION_POINT, '$1');

const isDigit = (char: string, symbols: NumberSymbols) =>
  (char >= '0' && char <= '9') || symbols.digits.includes(char);

const getSeparators = (symbols: NumberSymbols) =>
  new Set([
    '.',
    ',',
    symbols.decimal,
    symbols.group,
    ...APOSTROPHES,
    // A locale that groups with a space (`fr`) gets a plain space from the keyboard.
    ...(symbols.group.trim() === '' ? [' '] : []),
  ]);

/**
 * Keeps what a number can hold while it is typed or pasted: digits, a sign at the start, and the
 * separators `parseNumber` reads (`.`, `,` and those of the locale). Full-width characters become the
 * usual ones.
 */
export const sanitizeNumber = (text: string, symbols: NumberSymbols): string => {
  const separators = getSeparators(symbols);
  let result = '';

  for (const char of normalize(text)) {
    if (result === '' && LEADING.test(char)) {
      continue;
    }

    if (
      isDigit(char, symbols) ||
      separators.has(char) ||
      ((SIGNS.has(char) || char === symbols.minus) && result === '')
    ) {
      result += char;
    }
  }

  return result;
};

/**
 * Whether `sanitizeNumber` would join digits that something else keeps apart, as in `1e5`, `10-20` or
 * `12/05/2024`: the result would be a number that nobody wrote.
 */
export const joinsNumbers = (text: string, symbols: NumberSymbols): boolean => {
  const separators = getSeparators(symbols);
  const plain = normalize(text);
  let gap = -1;
  let afterDigit = false;

  for (let index = 0; index < plain.length; index++) {
    const char = plain.charAt(index);

    if (isDigit(char, symbols)) {
      if (gap !== -1 && !GROUPING_SPACE.test(plain.slice(gap))) {
        return true;
      }

      gap = -1;
      afterDigit = true;
    } else if (afterDigit && gap === -1 && !separators.has(char)) {
      gap = index;
    }
  }

  return false;
};
