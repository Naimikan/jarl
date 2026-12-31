import { afterEach, describe, expect, it, vi } from 'vitest';

import { getOpenSelect } from './openSelect';

// The lists themselves are tested in a browser, in `foreignLayers.browser.test.tsx`.
describe('getOpenSelect', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it('finds none in a browser that does not know `:open`', () => {
    const select = document.createElement('select');

    document.body.append(select);
    select.focus();
    vi.spyOn(select, 'closest').mockImplementation((selector) => {
      throw new DOMException(`'${selector}' is not a valid selector.`, 'SyntaxError');
    });

    expect(getOpenSelect(document)).toBeNull();
    expect(select.closest).toHaveBeenCalledOnce();
  });
});
