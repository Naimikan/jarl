import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import type { ReactNode } from 'react';

import { centerOf, HAS_TOUCH, pressAt, settle, tapAt } from '@/__tests__/input.test-utils';

import { useCheckbox } from '../hooks/useCheckbox';
import { Checkbox } from './Checkbox';

interface SubjectProps {
  checked?: boolean;
  children?: ReactNode;
  disabled?: boolean;
  focusable?: boolean;
  indeterminate?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}

const DivCheckbox = ({ children, ...props }: SubjectProps) => (
  <div {...useCheckbox<HTMLDivElement, SubjectProps>({ ...props, nativeInput: false })}>
    {children}
  </div>
);

const NativeCheckbox = (props: SubjectProps) => <Checkbox {...props} />;

const checkbox = (name: string) => page.getByRole('checkbox', { name, exact: true }).element();

describe.each([
  ['a native input', NativeCheckbox],
  ['a non-native element', DivCheckbox],
])('Checkbox in a browser, on %s', (_, Subject) => {
  afterEach(() => window.scrollTo(0, 0));

  it('toggles once with each Space, and does not scroll the page', async () => {
    const onCheckedChange = vi.fn();
    render(
      <div style={{ height: 3000 }}>
        <Subject onCheckedChange={onCheckedChange}>News</Subject>
      </div>,
    );
    await userEvent.tab();
    expect(checkbox('News')).toHaveFocus();

    await userEvent.keyboard('[Space]');
    expect(checkbox('News')).toBeChecked();

    await userEvent.keyboard('[Space]');
    expect(checkbox('News')).not.toBeChecked();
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
    expect(checkbox('News')).not.toBeChecked();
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
    expect(checkbox('Offers')).toHaveFocus();

    await userEvent.keyboard('[/Space]');
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it('keeps the state of its props when nothing updates them', async () => {
    const onCheckedChange = vi.fn();
    render(
      <>
        <Subject checked={false} onCheckedChange={onCheckedChange}>
          Controlled
        </Subject>
        <Subject indeterminate onCheckedChange={onCheckedChange}>
          Mixed
        </Subject>
      </>,
    );
    await userEvent.tab();
    await userEvent.keyboard('[Space][Space]');
    expect(checkbox('Controlled')).not.toBeChecked();
    expect(onCheckedChange.mock.calls.map(([checked]) => checked)).toEqual([true, true]);

    await userEvent.tab();
    await userEvent.keyboard('[Space]');
    expect(onCheckedChange).toHaveBeenCalledTimes(3);
    expect(checkbox('Mixed')).toBePartiallyChecked();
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
      expect(checkbox(name)).toHaveFocus();
    }

    await userEvent.tab({ shift: true });
    expect(checkbox('Focusable')).toHaveFocus();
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
    expect(checkbox('News')).toHaveFocus();

    await userEvent.keyboard('[Space]');
    await pressAt(centerOf(page.getByText('News').element()));
    await settle();
    expect(onCheckedChange).not.toHaveBeenCalled();
    expect(checkbox('News')).not.toBeChecked();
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
    expect(checkbox('News')).toHaveFocus();
    await userEvent.keyboard('[Space]');
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    expect(checkbox('News')).toBeChecked();
  });

  it('toggles once with a press on its text', async () => {
    const onCheckedChange = vi.fn();
    render(<Subject onCheckedChange={onCheckedChange}>News</Subject>);

    await pressAt(centerOf(page.getByText('News').element()));
    expect(checkbox('News')).toBeChecked();
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
  });

  it.runIf(HAS_TOUCH)('toggles once with a tap on its text', async () => {
    const onCheckedChange = vi.fn();
    render(<Subject onCheckedChange={onCheckedChange}>News</Subject>);

    await tapAt(centerOf(page.getByText('News').element()));
    await vi.waitFor(() => expect(checkbox('News')).toBeChecked());
    await settle();
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
  });
});

// Not on a native input: Firefox and WebKit toggle it when the focus comes back before the key goes up.
it('useCheckbox forgets a press with Space when the focus leaves and comes back', async () => {
  const onCheckedChange = vi.fn();
  render(
    <>
      <DivCheckbox onCheckedChange={onCheckedChange}>News</DivCheckbox>
      <DivCheckbox>Offers</DivCheckbox>
    </>,
  );
  await userEvent.tab();
  await userEvent.keyboard('[Space>]');
  await userEvent.tab();
  await userEvent.tab({ shift: true });
  expect(checkbox('News')).toHaveFocus();

  await userEvent.keyboard('[/Space]');
  expect(onCheckedChange).not.toHaveBeenCalled();
});

describe('Checkbox with a link in its text, in a browser', () => {
  afterEach(() => {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  });

  it('follows the link without toggling', async () => {
    const onCheckedChange = vi.fn();
    render(
      <Checkbox onCheckedChange={onCheckedChange}>
        I accept the <a href="#terms">terms</a>
      </Checkbox>,
    );

    await page.getByRole('link', { name: 'terms' }).click();
    expect(window.location.hash).toBe('#terms');
    expect(onCheckedChange).not.toHaveBeenCalled();
  });
});
