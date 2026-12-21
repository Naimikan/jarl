import { afterEach, describe, expect, it } from 'vitest';

import { getActiveElement } from './getActiveElement';

describe('getActiveElement', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('returns the focused element of the document', () => {
    const button = document.createElement('button');

    document.body.append(button);
    button.focus();

    expect(getActiveElement(document)).toBe(button);
  });

  it('returns the focused element inside a shadow root', () => {
    const host = document.createElement('div');
    const button = document.createElement('button');

    document.body.append(host);
    host.attachShadow({ mode: 'open' }).append(button);
    button.focus();

    expect(getActiveElement(document)).toBe(button);
  });
});
