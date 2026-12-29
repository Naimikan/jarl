import { describe, expect, it } from 'vitest';

import { joinTokens } from './joinTokens';

describe('joinTokens', () => {
  it('joins the lists in order, with each token once', () => {
    expect(joinTokens('a b', undefined, 'b c', 'a')).toBe('a b c');
  });

  it('leaves out the spaces that are left over', () => {
    expect(joinTokens(' a ', '', '  b\n')).toBe('a b');
  });

  it('returns nothing when there are no tokens', () => {
    expect(joinTokens(undefined, '', ' ')).toBeUndefined();
  });
});
