import { render } from '@testing-library/react';
import { afterEach, describe, expect, inject, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import type { FormEvent, ReactNode } from 'react';

import { centerOf, HAS_TOUCH, pressAt, settle, tapAt } from '@/__tests__/input.test-utils';

import { useSwitch } from '../hooks/useSwitch';
import { Switch } from './Switch';
import { SwitchControl } from './SwitchControl';
import { SwitchThumb } from './SwitchThumb';

interface SubjectProps {
  checked?: boolean;
  children?: ReactNode;
  disabled?: boolean;
  focusable?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}

const DivSwitch = ({ children, ...props }: SubjectProps) => (
  <div {...useSwitch<HTMLDivElement, SubjectProps>({ ...props, nativeInput: false })}>
    {children}
  </div>
);

const NativeSwitch = (props: SubjectProps) => <Switch {...props} />;

const switchOf = (name: string) => page.getByRole('switch', { name, exact: true }).element();

describe.each([
  ['a native input', NativeSwitch],
  ['a non-native element', DivSwitch],
])('Switch in a browser, on %s', (_, Subject) => {
  afterEach(() => window.scrollTo(0, 0));

  it('toggles once with each Space, and does not scroll the page', async () => {
    const onCheckedChange = vi.fn();
    render(
      <div style={{ height: 3000 }}>
        <Subject onCheckedChange={onCheckedChange}>News</Subject>
      </div>,
    );
    await userEvent.tab();
    expect(switchOf('News')).toHaveFocus();

    await userEvent.keyboard('[Space]');
    expect(switchOf('News')).toBeChecked();

    await userEvent.keyboard('[Space]');
    expect(switchOf('News')).not.toBeChecked();
    expect(onCheckedChange.mock.calls.map(([checked]) => checked)).toEqual([true, false]);
    await settle();
    expect(window.scrollY).toBe(0);
  });

  it('does not toggle with Enter', async () => {
    const onCheckedChange = vi.fn();
    render(<Subject onCheckedChange={onCheckedChange}>News</Subject>);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(onCheckedChange).not.toHaveBeenCalled();
    expect(switchOf('News')).not.toBeChecked();
  });

  it('does not toggle when the focus leaves before Space goes up', async () => {
    const onCheckedChange = vi.fn();
    render(
      <>
        <Subject onCheckedChange={onCheckedChange}>News</Subject>
        <Subject onCheckedChange={onCheckedChange}>Offers</Subject>
      </>,
    );
    await userEvent.tab();
    await userEvent.keyboard('[Space>]');
    await userEvent.tab();
    expect(switchOf('Offers')).toHaveFocus();

    await userEvent.keyboard('[/Space]');
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it('keeps the state of its props when nothing updates them', async () => {
    const onCheckedChange = vi.fn();
    render(
      <Subject checked={false} onCheckedChange={onCheckedChange}>
        Controlled
      </Subject>,
    );
    await userEvent.tab();
    await userEvent.keyboard('[Space][Space]');
    expect(switchOf('Controlled')).not.toBeChecked();
    expect(onCheckedChange.mock.calls.map(([checked]) => checked)).toEqual([true, true]);
  });

  it('is skipped by Tab when disabled, unless it is focusable', async () => {
    render(
      <>
        <Subject>First</Subject>
        <Subject disabled>Disabled</Subject>
        <Subject disabled focusable>
          Focusable
        </Subject>
        <Subject>Last</Subject>
      </>,
    );

    for (const name of ['First', 'Focusable', 'Last']) {
      await userEvent.tab();
      expect(switchOf(name)).toHaveFocus();
    }

    await userEvent.tab({ shift: true });
    expect(switchOf('Focusable')).toHaveFocus();
  });

  it('does not change when disabled and focusable, and Space does not scroll', async () => {
    const onCheckedChange = vi.fn();
    render(
      <div style={{ height: 3000 }}>
        <Subject disabled focusable onCheckedChange={onCheckedChange}>
          News
        </Subject>
      </div>,
    );
    await userEvent.tab();
    expect(switchOf('News')).toHaveFocus();

    await userEvent.keyboard('[Space]');
    await pressAt(centerOf(page.getByText('News').element()));
    await settle();
    expect(onCheckedChange).not.toHaveBeenCalled();
    expect(switchOf('News')).not.toBeChecked();
    expect(window.scrollY).toBe(0);
  });

  // The browser undoes the change of a cancelled click, and React does not see it.
  it('reports the first Space after one while it was disabled and focusable', async () => {
    const onCheckedChange = vi.fn();
    const { rerender } = render(
      <Subject disabled focusable onCheckedChange={onCheckedChange}>
        News
      </Subject>,
    );
    await userEvent.tab();
    await userEvent.keyboard('[Space]');

    rerender(
      <Subject focusable onCheckedChange={onCheckedChange}>
        News
      </Subject>,
    );
    expect(switchOf('News')).toHaveFocus();
    await userEvent.keyboard('[Space]');
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    expect(switchOf('News')).toBeChecked();
  });

  it('toggles once with a press on its text', async () => {
    const onCheckedChange = vi.fn();
    render(<Subject onCheckedChange={onCheckedChange}>News</Subject>);

    await pressAt(centerOf(page.getByText('News').element()));
    expect(switchOf('News')).toBeChecked();
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
  });

  it.runIf(HAS_TOUCH)('toggles once with a tap on its text', async () => {
    const onCheckedChange = vi.fn();
    render(<Subject onCheckedChange={onCheckedChange}>News</Subject>);

    await tapAt(centerOf(page.getByText('News').element()));
    await vi.waitFor(() => expect(switchOf('News')).toBeChecked());
    await settle();
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
  });
});

// Not on a native input: Firefox and WebKit toggle it when the focus comes back before the key goes up.
it('useSwitch forgets a press with Space when the focus leaves and comes back', async () => {
  const onCheckedChange = vi.fn();
  render(
    <>
      <DivSwitch onCheckedChange={onCheckedChange}>News</DivSwitch>
      <DivSwitch>Offers</DivSwitch>
    </>,
  );
  await userEvent.tab();
  await userEvent.keyboard('[Space>]');
  await userEvent.tab();
  await userEvent.tab({ shift: true });
  expect(switchOf('News')).toHaveFocus();

  await userEvent.keyboard('[/Space]');
  expect(onCheckedChange).not.toHaveBeenCalled();
});

describe('Switch with a link in its text, in a browser', () => {
  afterEach(() => {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  });

  it('follows the link without toggling', async () => {
    const onCheckedChange = vi.fn();
    render(
      <Switch onCheckedChange={onCheckedChange}>
        I accept the <a href="#terms">terms</a>
      </Switch>,
    );

    await page.getByRole('link', { name: 'terms' }).click();
    expect(window.location.hash).toBe('#terms');
    expect(onCheckedChange).not.toHaveBeenCalled();
  });
});

it('Switch submits the form with Enter, and keeps its state', async () => {
  const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
  render(
    <form onSubmit={onSubmit}>
      <Switch>News</Switch>
      <button type="submit">Save</button>
    </form>,
  );
  await userEvent.tab();
  await userEvent.keyboard('{Enter}');
  expect(onSubmit).toHaveBeenCalledTimes(1);
  expect(switchOf('News')).not.toBeChecked();
});

// With the styles of the theme, which place the thumb over the input.
const Themed = ({ dir, onCheckedChange }: { dir?: 'rtl'; onCheckedChange?: () => void }) => (
  <div dir={dir}>
    <style>{inject('themeStyles').switch}</style>
    <SwitchControl data-testid="control">
      <Switch aria-label="Dark mode" onCheckedChange={onCheckedChange} />
      <SwitchThumb data-testid="thumb" style={{ transition: 'none' }}>
        A
      </SwitchThumb>
    </SwitchControl>
  </div>
);

describe('Switch with content in its thumb, in a browser', () => {
  const boxOf = (id: string) => page.getByTestId(id).element().getBoundingClientRect();

  it.each([[undefined], ['rtl' as const]])(
    'moves the thumb to the other end when it is on (dir: %s)',
    async (dir) => {
      render(<Themed dir={dir} />);
      const control = boxOf('control');
      const gapStart = () => boxOf('thumb').left - control.left;
      const gapEnd = () => control.right - boxOf('thumb').right;
      const [off, on] = dir === 'rtl' ? [gapEnd, gapStart] : [gapStart, gapEnd];

      expect([control.width, control.height]).toEqual([40, 22]);
      expect(off()).toBeCloseTo(3, 1);

      await userEvent.tab();
      await userEvent.keyboard('[Space]');
      expect(on()).toBeCloseTo(3, 1);
    },
  );

  it('draws the focus ring around the label, and only there', async () => {
    render(
      <>
        <style>
          {inject('themeStyles').switch}
          {'.jarl-switch-label { --jarl-switch-focus-outline-color: red; }'}
        </style>
        <label className="jarl-switch-label" data-testid="label">
          <SwitchControl>
            <Switch />
            <SwitchThumb>A</SwitchThumb>
          </SwitchControl>
          Dark mode
        </label>
      </>,
    );

    await userEvent.tab();
    expect(getComputedStyle(page.getByTestId('label').element()).outlineStyle).toBe('solid');
    expect(getComputedStyle(switchOf('Dark mode')).outlineStyle).toBe('none');
  });

  it('changes once with a press on the thumb', async () => {
    const onCheckedChange = vi.fn();
    render(<Themed onCheckedChange={onCheckedChange} />);

    await pressAt(centerOf(page.getByTestId('thumb').element()));
    expect(switchOf('Dark mode')).toBeChecked();
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
  });

  it.runIf(HAS_TOUCH)('changes once with a tap on the thumb', async () => {
    const onCheckedChange = vi.fn();
    render(<Themed onCheckedChange={onCheckedChange} />);

    await tapAt(centerOf(page.getByTestId('thumb').element()));
    await vi.waitFor(() => expect(switchOf('Dark mode')).toBeChecked());
    await settle();
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
  });
});

describe('A row with a switch, in a browser', () => {
  const renderRow = (text: string) =>
    render(
      <>
        <style>{inject('themeStyles').switch}</style>
        <div data-testid="container" style={{ inlineSize: 200, overflow: 'auto' }}>
          <label className="jarl-switch-row">
            {text}
            <Switch />
          </label>
        </div>
      </>,
    );

  it.each(['News', 'https://example.com/settings/notifications/weekly-digest-of-news'])(
    'fits in its container: %s',
    (text) => {
      renderRow(text);
      const container = page.getByTestId('container').element();

      expect(container.scrollWidth).toBe(container.clientWidth);
      expect(container.scrollHeight).toBe(container.clientHeight);
      expect(page.getByRole('switch').element().getBoundingClientRect().width).toBe(40);
    },
  );
});

describe('The thumb of a control, in a browser', () => {
  const thumbOf = (element: Element) => getComputedStyle(element, '::before').content;

  it('is the one of the switch until the control has a SwitchThumb', () => {
    render(
      <>
        <style>{inject('themeStyles').switch}</style>
        <SwitchControl>
          <Switch aria-label="Without" />
        </SwitchControl>
        <SwitchControl>
          <Switch aria-label="With" />
          <SwitchThumb />
        </SwitchControl>
      </>,
    );

    expect(thumbOf(switchOf('Without'))).toBe('""');
    expect(thumbOf(switchOf('With'))).toBe('none');
  });

  it('fits an image of any size', () => {
    const image = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"/>')}`;
    render(
      <>
        <style>{inject('themeStyles').switch}</style>
        <SwitchControl>
          <Switch aria-label="Work account" />
          <SwitchThumb>
            <img alt="" data-testid="image" src={image} />
          </SwitchThumb>
        </SwitchControl>
      </>,
    );
    const { height, width } = page.getByTestId('image').element().getBoundingClientRect();

    expect([width, height]).toEqual([16, 16]);
  });
});
