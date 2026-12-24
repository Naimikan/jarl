import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import type { ReactNode } from 'react';

import { centerOf, HAS_TOUCH, settle, tapAt } from '@/__tests__/input.test-utils';

import { useButton } from '../hooks/useButton';
import { Button } from './Button';
import type { ButtonProps, UseButtonProps } from '../types/Button.types';

const DivButton = ({ children, ...props }: UseButtonProps & { children?: ReactNode }) => (
  <div {...useButton({ ...props, nativeButton: false })}>{children}</div>
);

const NativeButton = (props: Pick<ButtonProps, 'children'> & UseButtonProps) => (
  <Button {...props} />
);

const button = (name: string) => page.getByRole('button', { name, exact: true }).element();

describe.each([
  ['a native button', NativeButton],
  ['a non-native element', DivButton],
])('Button in a browser, on %s', (_, Subject) => {
  afterEach(() => window.scrollTo(0, 0));

  it('clicks once with Enter, on key down', async () => {
    const onClick = vi.fn();
    render(<Subject onClick={onClick}>Save</Subject>);
    await userEvent.tab();
    expect(button('Save')).toHaveFocus();

    await userEvent.keyboard('{Enter>}');
    expect(onClick).toHaveBeenCalledTimes(1);

    await userEvent.keyboard('{/Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('clicks once with Space, on key up, and does not scroll the page', async () => {
    const onClick = vi.fn();
    render(
      <div style={{ height: 3000 }}>
        <Subject onClick={onClick}>Save</Subject>
      </div>,
    );
    await userEvent.tab();

    await userEvent.keyboard('[Space>]');
    expect(onClick).not.toHaveBeenCalled();

    await userEvent.keyboard('[/Space]');
    expect(onClick).toHaveBeenCalledTimes(1);
    await settle();
    expect(window.scrollY).toBe(0);
  });

  it('does not click when the focus leaves before Space goes up', async () => {
    const onClick = vi.fn();
    const onNextClick = vi.fn();
    render(
      <>
        <Subject onClick={onClick}>Save</Subject>
        <Subject onClick={onNextClick}>Next</Subject>
      </>,
    );
    await userEvent.tab();
    await userEvent.keyboard('[Space>]');
    await userEvent.tab();
    expect(button('Next')).toHaveFocus();

    await userEvent.keyboard('[/Space]');
    expect(onClick).not.toHaveBeenCalled();
    expect(onNextClick).not.toHaveBeenCalled();
  });

  it.each(['{Enter}', '[Space]'])(
    'does not press the button its click focuses, with %s',
    async (key) => {
      const onNextClick = vi.fn();
      render(
        <>
          <Subject onClick={() => (button('Next') as HTMLElement).focus()}>Save</Subject>
          <button onClick={onNextClick} type="button">
            Next
          </button>
        </>,
      );
      await userEvent.tab();
      await userEvent.keyboard(key);
      expect(button('Next')).toHaveFocus();
      expect(onNextClick).not.toHaveBeenCalled();
    },
  );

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
    const names: (string | null | undefined)[] = [];

    for (let press = 0; press < 3; press += 1) {
      await userEvent.tab();
      names.push(document.activeElement?.textContent);
    }

    expect(names).toEqual(['First', 'Focusable', 'Last']);

    await userEvent.tab({ shift: true });
    expect(button('Focusable')).toHaveFocus();
  });

  it('does nothing with the keyboard when disabled and focusable, and Space does not scroll', async () => {
    const onClick = vi.fn();
    const onKeyDown = vi.fn();
    render(
      <div style={{ height: 3000 }}>
        <Subject disabled focusable onClick={onClick} onKeyDown={onKeyDown}>
          Save
        </Subject>
      </div>,
    );
    await userEvent.tab();
    expect(button('Save')).toHaveFocus();

    await userEvent.keyboard('{Enter}[Space]');
    await settle();
    expect(onClick).not.toHaveBeenCalled();
    expect(onKeyDown).not.toHaveBeenCalled();
    expect(window.scrollY).toBe(0);
  });

  it.runIf(HAS_TOUCH)('clicks once with a tap', async () => {
    const onClick = vi.fn();
    render(<Subject onClick={onClick}>Save</Subject>);

    await tapAt(centerOf(button('Save')));
    await vi.waitFor(() => expect(onClick).toHaveBeenCalled());
    await settle();
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

// Not on a native button: Firefox and WebKit click when the focus comes back before the key goes up.
it('useButton forgets a press with Space when the focus leaves and comes back', async () => {
  const onClick = vi.fn();
  render(
    <>
      <DivButton onClick={onClick}>Save</DivButton>
      <DivButton>Next</DivButton>
    </>,
  );
  await userEvent.tab();
  await userEvent.keyboard('[Space>]');
  await userEvent.tab();
  await userEvent.tab({ shift: true });
  expect(button('Save')).toHaveFocus();

  await userEvent.keyboard('[/Space]');
  expect(onClick).not.toHaveBeenCalled();
});

describe('Button in a form, in a browser', () => {
  it.each(['{Enter}', '[Space]'])(
    'submits once with %s, but not when disabled and focusable',
    async (key) => {
      const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
      const form = (disabled: boolean) => (
        <form onSubmit={onSubmit}>
          <Button disabled={disabled} focusable type="submit">
            Save
          </Button>
        </form>
      );
      const { rerender } = render(form(false));
      await userEvent.tab();
      await userEvent.keyboard(key);
      expect(onSubmit).toHaveBeenCalledTimes(1);

      rerender(form(true));
      expect(button('Save')).toHaveFocus();
      await userEvent.keyboard(key);
      await settle();
      expect(onSubmit).toHaveBeenCalledTimes(1);
    },
  );
});
