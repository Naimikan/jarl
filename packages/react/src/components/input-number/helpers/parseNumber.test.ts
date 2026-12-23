import { describe, expect, it } from 'vitest';

import { getNumberSymbols } from './getNumberSymbols';
import { parseNumber } from './parseNumber';
import { sanitizeNumber } from './sanitizeNumber';

const read = (locale: string, text: string) => parseNumber(text, getNumberSymbols(locale));

describe('parseNumber', () => {
  it.each([
    ['', null],
    ['-', null],
    ['.', null],
    ['12', 12],
    ['-1.5', -1.5],
    ['+3', 3],
    ['.5', 0.5],
    ['1,234.5', 1234.5],
    ['1,234,567', 1234567],
    ['1,5', 15],
    ['1.2.3', null],
    [' 7 ', 7],
  ])('reads %j in en-US as %j', (text, expected) => {
    expect(read('en-US', text)).toBe(expected);
  });

  it.each([
    ['1,5', 1.5],
    ['1.234,5', 1234.5],
    ['1.234', 1234],
    ['1.234.567', 1234567],
    ['1,234.5', 1234.5],
    ['-0,25', -0.25],
    ['1,2,3', null],
  ])('reads %j in es-ES as %j', (text, expected) => {
    expect(read('es-ES', text)).toBe(expected);
  });

  it('reads the separators of other locales', () => {
    expect(read('fr-FR', '1\u202f234,5')).toBe(1234.5);
    expect(read('fr-FR', '1 234,5')).toBe(1234.5);
    expect(read('fr-FR', '1.5')).toBe(1.5);
    expect(read('de-CH', '1\u2019234.5')).toBe(1234.5);
    expect(read('de-CH', "1'234.5")).toBe(1234.5);
    expect(read('sv-SE', '\u22121,5')).toBe(-1.5);
    expect(read('ar-EG', '\u0661\u066c\u0662\u0663\u0664\u066b\u0665')).toBe(1234.5);
  });
});

describe('sanitizeNumber', () => {
  it('keeps digits, separators and a leading sign', () => {
    const symbols = getNumberSymbols('en-US');

    expect(sanitizeNumber('€1a2,3.4-', symbols)).toBe('12,3.4');
    expect(sanitizeNumber('-12', symbols)).toBe('-12');
  });

  it('round-trips what each locale formats, whatever its ICU version', () => {
    for (const locale of ['en-US', 'es-ES', 'de-DE', 'de-CH', 'fr-FR', 'sv-SE', 'ar-EG', 'hi-IN']) {
      const text = new Intl.NumberFormat(locale).format(-1234567.25);

      expect(read(locale, sanitizeNumber(text, getNumberSymbols(locale)))).toBe(-1234567.25);
    }
  });

  it('keeps the characters of the locale', () => {
    expect(sanitizeNumber('1 234,5', getNumberSymbols('fr-FR'))).toBe('1 234,5');
    expect(sanitizeNumber('\u0661\u066b\u0665', getNumberSymbols('ar-EG'))).toBe(
      '\u0661\u066b\u0665',
    );
  });
});
