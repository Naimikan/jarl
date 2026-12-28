import { createEvent, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';

import { useSwitch } from './useSwitch';
import type { UseSwitchProps } from '../types/Switch.types';

const NativeSwitch = (props: UseSwitchProps<HTMLInputElement>) => (
  <input aria-label="Wi-Fi" {...useSwitch<HTMLInputElement, typeof props>(props)} />
);

const DivSwitch = ({
  children = 'Wi-Fi',
  ...props
}: UseSwitchProps<HTMLDivElement> & { children?: ReactNode }) => (
  <div {...useSwitch<HTMLDivElement, typeof props>({ nativeInput: false, ...props })}>
    {children}
  </div>
);

// Also a type test: `type` must be the one of the button.
const ButtonSwitch = () => {
  const switchProps = useSwitch({ nativeInput: false });

  return (
    <button type="button" {...switchProps}>
      Wi-Fi
    </button>
  );
};

const getSwitch = () => screen.getByRole('switch');

const pressSpace = (element: HTMLElement) => {
  fireEvent.keyDown(element, { key: ' ' });
  fireEvent.keyUp(element, { key: ' ' });
};

// Spread, because the linter takes a literal `aria-invalid={undefined}` for a mistake.
const undefinedAriaInvalid = { 'aria-invalid': undefined };

describe('useSwitch', () => {
  it('leaves the state of a native input to the browser: no aria-checked nor data-state', () => {
    render(<NativeSwitch defaultChecked />);

    expect(getSwitch()).toHaveProperty('type', 'checkbox');
    expect(getSwitch()).toHaveProperty('checked', true);
    expect(getSwitch().hasAttribute('aria-checked')).toBe(false);
    expect(getSwitch().hasAttribute('data-state')).toBe(false);
  });

  it.each([
    ['a native', <NativeSwitch {...undefinedAriaInvalid} invalid key="native" />],
    ['a non-native', <DivSwitch {...undefinedAriaInvalid} invalid key="div" />],
  ])('is announced as invalid with aria-invalid={undefined}, on %s element', (_name, element) => {
    render(element);

    expect(getSwitch().getAttribute('aria-invalid')).toBe('true');
  });

  it.each([false, 'grammar'] as const)('keeps aria-invalid={%j} over invalid', (ariaInvalid) => {
    render(<NativeSwitch aria-invalid={ariaInvalid} invalid />);

    expect(getSwitch().getAttribute('aria-invalid')).toBe(String(ariaInvalid));
  });

  describe('on another element (nativeInput: false)', () => {
    it('adds the role, the state and the tab stop', () => {
      render(<DivSwitch />);

      expect(getSwitch().getAttribute('aria-checked')).toBe('false');
      expect(getSwitch().getAttribute('data-state')).toBe('unchecked');
      expect(getSwitch().tabIndex).toBe(0);
      expect(getSwitch().hasAttribute('type')).toBe(false);
    });

    it('changes on click and on Space, on key up', () => {
      const onCheckedChange = vi.fn();
      render(<DivSwitch onCheckedChange={onCheckedChange} />);

      fireEvent.click(getSwitch());
      expect(getSwitch().getAttribute('aria-checked')).toBe('true');
      expect(getSwitch().getAttribute('data-state')).toBe('checked');

      fireEvent.keyDown(getSwitch(), { key: ' ' });
      expect(onCheckedChange).toHaveBeenCalledTimes(1);

      fireEvent.keyUp(getSwitch(), { key: ' ' });
      expect(onCheckedChange.mock.calls.map(([checked]) => checked)).toEqual([true, false]);
    });

    it('works on a <button>, which keeps its type', () => {
      render(<ButtonSwitch />);

      fireEvent.click(getSwitch());

      expect(getSwitch().getAttribute('type')).toBe('button');
      expect(getSwitch().getAttribute('aria-checked')).toBe('true');
    });

    it('changes once while Space is held down', () => {
      const onCheckedChange = vi.fn();
      render(<DivSwitch onCheckedChange={onCheckedChange} />);

      fireEvent.keyDown(getSwitch(), { key: ' ' });
      fireEvent.keyDown(getSwitch(), { key: ' ', repeat: true });
      fireEvent.keyDown(getSwitch(), { key: ' ', repeat: true });
      fireEvent.keyUp(getSwitch(), { key: ' ' });

      expect(onCheckedChange).toHaveBeenCalledTimes(1);
    });

    it('does not change with Enter, as a native switch', () => {
      const onCheckedChange = vi.fn();
      render(<DivSwitch onCheckedChange={onCheckedChange} />);
      const event = createEvent.keyDown(getSwitch(), { key: 'Enter' });

      fireEvent(getSwitch(), event);

      expect(event.defaultPrevented).toBe(false);
      expect(onCheckedChange).not.toHaveBeenCalled();
    });

    it('lets the consumer cancel the key', () => {
      const onCheckedChange = vi.fn();
      render(
        <DivSwitch
          onCheckedChange={onCheckedChange}
          onKeyDown={(event) => event.preventDefault()}
        />,
      );

      pressSpace(getSwitch());

      expect(onCheckedChange).not.toHaveBeenCalled();
    });

    it('does not change when disabled', () => {
      const onCheckedChange = vi.fn();
      render(<DivSwitch disabled focusable onCheckedChange={onCheckedChange} />);

      fireEvent.click(getSwitch());
      pressSpace(getSwitch());

      expect(getSwitch().getAttribute('aria-disabled')).toBe('true');
      expect(onCheckedChange).not.toHaveBeenCalled();
    });

    it.each([
      ['', false],
      [' and focusable', true],
    ])(
      'is announced as disabled with aria-disabled={false}, when disabled%s',
      (_name, focusable) => {
        render(<DivSwitch aria-disabled={false} disabled focusable={focusable || undefined} />);

        expect(getSwitch().getAttribute('aria-disabled')).toBe('true');
      },
    );

    it.each([
      ['on', true],
      ['off', false],
    ])('is announced as %s with the opposite aria-checked', (_name, checked) => {
      render(<DivSwitch aria-checked={!checked} checked={checked} />);

      expect(getSwitch().getAttribute('aria-checked')).toBe(String(checked));
      expect(getSwitch().getAttribute('data-state')).toBe(checked ? 'checked' : 'unchecked');
    });
  });
});
