import type { NumberSymbols } from './getNumberSymbols';

const NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)$/;
// Bidirectional marks that some locales (`ar`) put around the sign.
const BIDI_MARKS = /[\u061c\u200e\u200f]/g;
// Spaces and apostrophes only ever group digits; which one a locale uses depends on the ICU version
// (`de-CH` has both `'` and `’`), so any of them is left out.
const GROUP_MARKS = /[\s\u00a0\u202f'\u2018\u2019\u02bc]/g;

const count = (text: string, char: string) => text.split(char).length - 1;

/**
 * The number in a text written in the locale of `symbols`, or `null` for an empty text or one that
 * is not a number yet (`-`, `,`).
 *
 * The locale's decimal separator is the decimal separator and its group separator is left out
 * (`1.234,5` in `es`). A `.` or `,` that is neither, such as `.` in `fr`, is a decimal separator too,
 * so any keyboard can type one. A pasted text with both `.` and `,` takes the last one as the decimal
 * separator, whatever the locale (`1,234.5` in `es`).
 */
export const parseNumber = (text: string, symbols: NumberSymbols): number | null => {
  let normalized = text.replace(BIDI_MARKS, '');

  symbols.digits.forEach((digit, index) => {
    if (digit !== String(index)) {
      normalized = normalized.replaceAll(digit, String(index));
    }
  });

  normalized = normalized
    .replaceAll(symbols.minus, '-')
    .replaceAll('\u2212', '-')
    .replace(GROUP_MARKS, '');

  const { decimal, group } = symbols;
  const isSeparator = (char: string) => char === '.' || char === ',';

  if (group && !isSeparator(group)) {
    normalized = normalized.replaceAll(group, '');
  }

  if (!isSeparator(decimal)) {
    normalized = normalized.replaceAll(decimal, '.');
  }

  if (count(normalized, '.') && count(normalized, ',')) {
    const last = normalized.lastIndexOf('.') > normalized.lastIndexOf(',') ? '.' : ',';

    normalized = normalized.replaceAll(last === '.' ? ',' : '.', '');
  } else if (isSeparator(group)) {
    normalized = normalized.replaceAll(group, '');
  }

  normalized = normalized.replaceAll(',', '.');

  return NUMBER.test(normalized) ? Number(normalized) : null;
};
