import { afterEach, describe, expect, it } from 'vitest';

import { containsComposed } from './containsComposed';

afterEach(() => {
  document.body.replaceChildren();
});

describe('containsComposed', () => {
  it('finds itself and what is inside, not what is outside', () => {
    document.body.innerHTML = '<div><p><b></b></p></div><i></i>';
    const div = document.querySelector('div') as Element;

    expect(containsComposed(div, div)).toBe(true);
    expect(containsComposed(div, document.querySelector('b'))).toBe(true);
    expect(containsComposed(div, document.querySelector('i'))).toBe(false);
    expect(containsComposed(div, null)).toBe(false);
  });

  it('goes up from a shadow root to its host', () => {
    document.body.innerHTML = '<div><section></section></div>';
    const shadow = document.querySelector('section')?.attachShadow({ mode: 'open' }) as ShadowRoot;
    shadow.innerHTML = '<button></button>';

    expect(
      containsComposed(document.querySelector('div') as Element, shadow.querySelector('button')),
    ).toBe(true);
  });
});
