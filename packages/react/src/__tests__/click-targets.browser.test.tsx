import { render } from '@testing-library/react';
import { describe, expect, inject, it } from 'vitest';
import type { ReactNode } from 'react';

import { Checkbox } from '@/components/checkbox';
import { Radio } from '@/components/radio';
import { Switch, SwitchControl, SwitchThumb } from '@/components/switch';

const CONTROLS: Record<string, (text?: string) => ReactNode> = {
  Checkbox: (text) => <Checkbox aria-label="Control">{text}</Checkbox>,
  Radio: (text) => (
    <Radio aria-label="Control" value="a">
      {text}
    </Radio>
  ),
  Switch: (text) => <Switch aria-label="Control">{text}</Switch>,
  'Switch with a SwitchThumb': (text) => (
    <label className="jarl-switch-label">
      <SwitchControl>
        <Switch aria-label="Control" />
        <SwitchThumb />
      </SwitchControl>
      {text}
    </label>
  ),
};

const show = (control: ReactNode, { dir, padding }: { dir?: 'rtl'; padding?: number } = {}) => {
  const { container } = render(
    <>
      <style>{Object.values(inject('themeStyles')).join('')}</style>
      <div
        data-testid="scroller"
        dir={dir}
        style={{
          display: 'flex',
          font: '14px/20px sans-serif',
          inlineSize: 'fit-content',
          overflow: 'auto',
          padding,
        }}
      >
        {control}
      </div>
    </>,
  );

  return {
    input: container.querySelector('input') as HTMLElement,
    scroller: container.querySelector('[data-testid="scroller"]') as HTMLElement,
  };
};

// The target is larger than the control, and has no room of its own at the end of a container.
describe.each(Object.entries(CONTROLS))('The 24px click target of a %s', (_, control) => {
  it.each([
    ['without text', undefined, undefined],
    ['without text, in RTL', undefined, 'rtl' as const],
    ['with a small text', 'News', undefined],
  ])('does not make its container scroll, %s', (_case, text, dir) => {
    const { scroller } = show(control(text), { dir });

    expect(scroller.scrollHeight).toBe(scroller.clientHeight);
    expect(scroller.scrollWidth).toBe(scroller.clientWidth);
  });

  it('takes the presses around the control', () => {
    const { input } = show(control(), { padding: 20 });
    const { height, left, top, width } = input.getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;
    const reachX = Math.max(width, 24) / 2 - 0.5;
    const reachY = Math.max(height, 24) / 2 - 0.5;

    for (const [pointX, pointY] of [
      [x, y - reachY],
      [x, y + reachY],
      [x - reachX, y],
      [x + reachX, y],
    ] as const) {
      expect(document.elementFromPoint(pointX, pointY)).toBe(input);
    }
  });
});

const BASELINE = <span data-testid="baseline" style={{ display: 'inline-block' }} />;

// `contain: layout` takes the baseline of the control away, which moved it in a line of text.
it.each([
  ['Checkbox without text', <Checkbox aria-label="Control" key="a" />, 4],
  ['Checkbox', <Checkbox key="b">News</Checkbox>, 2],
  ['Radio without text', <Radio aria-label="Control" key="c" value="a" />, 6],
  [
    'Radio',
    <Radio key="d" value="a">
      News
    </Radio>,
    4,
  ],
])('A %s sits below the baseline of the text around it', (_, control, below) => {
  const { container, getByTestId } = render(
    <>
      <style>{Object.values(inject('themeStyles')).join('')}</style>
      <div style={{ font: '16px/1.5 sans-serif' }}>
        Next {BASELINE} {control}
      </div>
    </>,
  );
  const { bottom } = (container.querySelector('input') as Element).getBoundingClientRect();

  expect(bottom - getByTestId('baseline').getBoundingClientRect().bottom).toBeCloseTo(below, 0);
});

it.each([
  ['Checkbox', <Checkbox key="a">News</Checkbox>],
  [
    'Radio',
    <Radio key="b" value="a">
      News
    </Radio>,
  ],
])('The label of a %s takes the alignment that the consumer sets', (name, control) => {
  const { container, getByText } = render(
    <>
      <style>{Object.values(inject('themeStyles')).join('')}</style>
      <style>{`.jarl-${name.toLowerCase()}-label {
        align-items: center; flex-direction: column; inline-size: 120px;
      }`}</style>
      {control}
    </>,
  );
  const centerOf = (element: Element) => {
    const { left, width } = element.getBoundingClientRect();

    return left + width / 2;
  };

  expect(centerOf(getByText('News'))).toBeCloseTo(
    centerOf(container.querySelector('input') as Element),
    0,
  );
});
