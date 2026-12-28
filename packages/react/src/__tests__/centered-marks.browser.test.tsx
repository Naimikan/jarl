import { render } from '@testing-library/react';
import { describe, expect, inject, it } from 'vitest';
import { page } from 'vitest/browser';

import { Checkbox } from '@/components/checkbox';
import { Radio } from '@/components/radio';

const MARKS = [
  ['checkbox', () => <Checkbox defaultChecked>Mark</Checkbox>],
  [
    'radio',
    () => (
      <Radio defaultChecked value="a">
        Mark
      </Radio>
    ),
  ],
] as const;

// Browsers move a mark that starts at half a pixel to a whole one, so it is drawn off center.
describe.each(MARKS)('The mark of a %s', (name, Control) => {
  it.each([15, 16, 18, 20, 24])('is a whole number of pixels from each side at %ipx', (size) => {
    render(
      <>
        <style>{`${Object.values(inject('themeStyles')).join('')}
          :root { --jarl-${name}-size: ${size}px; }`}</style>
        <Control />
      </>,
    );
    const element = page.getByRole(name).element();
    const { height, width } = getComputedStyle(element, '::before');
    const gap = (element.getBoundingClientRect().width - Number.parseFloat(width)) / 2;

    expect(height).toBe(width);
    expect(gap).toBeGreaterThan(0);
    expect(gap % 1).toBe(0);
  });

  // Firefox rounds the control and its mark separately when the control starts at a fraction.
  it.each([13, 14, 15, 16, 18])(
    'is in a control whole pixels below the top of its label, with a text of %ipx',
    (size) => {
      render(
        <>
          <style>{Object.values(inject('themeStyles')).join('')}</style>
          <div style={{ fontSize: size, lineHeight: 1.5 }}>
            <Control />
          </div>
        </>,
      );
      const element = page.getByRole(name).element();
      const label = element.closest('label') as HTMLElement;
      const offset = element.getBoundingClientRect().top - label.getBoundingClientRect().top;

      expect(offset % 1).toBeCloseTo(0);
    },
  );
});
