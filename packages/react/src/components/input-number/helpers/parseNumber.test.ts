import { describe, expect, it } from 'vitest';

import { parseNumber } from './parseNumber';

describe('parseNumber', () => {
  it.each([
    ['', null],
    ['-', null],
    ['.', null],
    ['12', 12],
    ['-1.5', -1.5],
    ['+3', 3],
    ['1,5', 1.5],
    ['.5', 0.5],
    ['1,234.5', 1234.5],
    ['1.234,5', 1234.5],
    ['1,234,567', 1234567],
    ['1.234.567', 1234567],
    ['1,2.3.4', null],
    [' 7 ', 7],
  ])('reads %j as %j', (text, expected) => {
    expect(parseNumber(text)).toBe(expected);
  });
});
