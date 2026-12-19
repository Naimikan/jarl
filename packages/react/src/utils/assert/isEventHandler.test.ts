import { describe, expect, it } from 'vitest';

import { isEventHandler } from './isEventHandler';

describe('isEventHandler', () => {
  describe('returns false', () => {
    it('when the value is empty string', () => {
      expect(isEventHandler('')).toBe(false);
    });

    it('when the value does not start with "on"', () => {
      expect(isEventHandler('click')).toBe(false);
    });
  });

  describe('returns true', () => {
    it('when the value starts with "on"', () => {
      expect(isEventHandler('on')).toBe(true);
    });
  });
});
