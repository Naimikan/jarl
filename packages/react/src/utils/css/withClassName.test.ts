import { describe, expect, it } from 'vitest';

import { withClassName } from './withClassName';

describe('withClassName', () => {
  it('returns the base class when there is no className', () => {
    expect(withClassName('jarl-button')).toBe('jarl-button');
    expect(withClassName('jarl-button', undefined)).toBe('jarl-button');
    expect(withClassName('jarl-button', '')).toBe('jarl-button');
  });

  it('appends the className after the base class', () => {
    expect(withClassName('jarl-button', 'custom')).toBe('jarl-button custom');
    expect(withClassName('jarl-button', 'one two')).toBe('jarl-button one two');
  });
});
