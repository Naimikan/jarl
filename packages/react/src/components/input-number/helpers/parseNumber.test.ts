import { describe, expect, it } from 'vitest';

import { getNumberSymbols } from './getNumberSymbols';
import { parseNumber } from './parseNumber';
import { joinsNumbers, sanitizeNumber } from './sanitizeNumber';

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
    ['-0', 0],
    ['1.234.567', 1234567],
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
    ['1,234,567', 1234567],
    ['1,234', 1.234],
    ['1234,567,890', null],
  ])('reads %j in es-ES as %j', (text, expected) => {
    expect(read('es-ES', text)).toBe(expected);
  });

  it('does not read a number too large to hold', () => {
    expect(read('en-US', '9'.repeat(400))).toBe(null);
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

    expect(sanitizeNumber('€12,3.4-', symbols)).toBe('12,3.4');
    expect(sanitizeNumber('-12', symbols)).toBe('-12');
  });

  it.each([
    ['fr-FR', ' -12'],
    ['fr-FR', '\u202f-12'],
    ['fr-FR', '\u00a0\u221212'],
    ['fr-FR', '€ -12'],
    ['de-CH', "'-12"],
    ['en-US', ' -12'],
  ])('keeps the sign after what only groups digits, in %s: %j', (locale, text) => {
    expect(read(locale, sanitizeNumber(text, getNumberSymbols(locale)))).toBe(-12);
  });

  it('round-trips what each locale formats, whatever its ICU version', () => {
    for (const locale of ['en-US', 'es-ES', 'de-DE', 'de-CH', 'fr-FR', 'sv-SE', 'ar-EG', 'hi-IN']) {
      const text = new Intl.NumberFormat(locale).format(-1234567.25);

      expect(read(locale, sanitizeNumber(text, getNumberSymbols(locale)))).toBe(-1234567.25);
    }
  });

  it.each([
    ['da-DK', 'DKK'],
    ['bg-BG', 'BGN'],
    ['es-PA', 'PAB'],
    ['ar-EG', 'EGP'],
    ['ar-AE', 'AED'],
    ['hi-IN', 'INR'],
    ['de-CH', 'CHF'],
    ['fr-FR', 'EUR'],
    ['en-US', 'USD'],
  ])('reads a pasted amount in %s and %s', (locale, currency) => {
    for (const amount of [12, -12, 1234.5, -1234.5]) {
      const text = new Intl.NumberFormat(locale, { currency, style: 'currency' }).format(amount);
      const symbols = getNumberSymbols(locale);

      expect(joinsNumbers(text, symbols), text).toBe(false);
      expect(read(locale, sanitizeNumber(text, symbols)), text).toBe(amount);
    }
  });

  it.each([
    ['Rs. -12', '-12'],
    ['Rs.500', '500'],
    ['$.50', '.50'],
    ['1.', '1.'],
    ['.5', '.5'],
    ['-.5', '-.5'],
  ])('tells the point of an abbreviation from the decimal one: %s', (text, expected) => {
    expect(sanitizeNumber(text, getNumberSymbols('en-US')).trim()).toBe(expected);
  });

  it('writes full-width characters as the usual ones', () => {
    expect(sanitizeNumber('－１，２３４．５', getNumberSymbols('ja-JP'))).toBe('-1,234.5');
    // What a Japanese keyboard types for the period and the minus.
    expect(sanitizeNumber('ー１２。５', getNumberSymbols('ja-JP'))).toBe('-12.5');
  });

  it('keeps the characters of the locale', () => {
    expect(sanitizeNumber('1 234,5', getNumberSymbols('fr-FR'))).toBe('1 234,5');
    expect(sanitizeNumber('\u0661\u066b\u0665', getNumberSymbols('ar-EG'))).toBe(
      '\u0661\u066b\u0665',
    );
  });
});

describe('joinsNumbers', () => {
  const joins = (text: string, locale = 'en-US') => joinsNumbers(text, getNumberSymbols(locale));

  it.each(['1e5', '1.5e-3', '10-20', '12/05/2024', '10 20', '5 €, 6 €', '１ｅ５'])(
    'finds more than one number in %j',
    (text) => {
      expect(joins(text)).toBe(true);
    },
  );

  it.each(['', '12', '-1,234.5', '€1,234.50', '12 %', '(5)', '1 234 567.5', 'about 7 kg', '１２'])(
    'finds one number at most in %j',
    (text) => {
      expect(joins(text)).toBe(false);
    },
  );

  it('takes the separators and digits of the locale', () => {
    expect(joins('1 234,5 €', 'fr-FR')).toBe(false);
    expect(joins('\u0661\u066c\u0662\u0663\u0664', 'ar-EG')).toBe(false);
    expect(joins('\u0661x\u0662', 'ar-EG')).toBe(true);
  });
});
