import { render } from '@testing-library/react';
import { describe, expect, inject, it } from 'vitest';
import { page } from 'vitest/browser';
import type { ReactNode } from 'react';

import { Checkbox } from '@/components/checkbox';
import { Radio } from '@/components/radio';

const MARKS: [name: 'checkbox' | 'radio', control: ReactNode][] = [
  ['checkbox', <Checkbox aria-label="Mark" defaultChecked key="checkbox" />],
  ['radio', <Radio aria-label="Mark" defaultChecked key="radio" value="a" />],
];

// Browsers move a mark that starts at half a pixel to a whole one, so it is drawn off center.
describe.each(MARKS)('The mark of a %s', (name, control) => {
  it.each([15, 16, 18, 20, 24])('is a whole number of pixels from each side at %ipx', (size) => {
    render(
      <>
        <style>{`${Object.values(inject('themeStyles')).join('')}
          :root { --jarl-${name}-size: ${size}px; }`}</style>
        {control}
      </>,
    );
    const element = page.getByRole(name).element();
    const { height, width } = getComputedStyle(element, '::before');
    const gap = (element.getBoundingClientRect().width - Number.parseFloat(width)) / 2;

    expect(height).toBe(width);
    expect(gap).toBeGreaterThan(0);
    expect(gap % 1).toBe(0);
  });
});
