import { createEvent, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { type ComponentProps, useState } from 'react';
import { describe, expect, expectTypeOf, it, vi } from 'vitest';

import { useCheckbox } from './useCheckbox';
import type { UseCheckboxProps } from '../types/Checkbox.types';

type NativeProps = UseCheckboxProps<HTMLInputElement> &
  Omit<ComponentProps<'input'>, keyof UseCheckboxProps>;
type NonNativeProps = UseCheckboxProps<HTMLDivElement> &
  Omit<ComponentProps<'div'>, keyof UseCheckboxProps>;

const NativeCheckbox = (props: NativeProps) => {
  const checkboxProps = useCheckbox(props);

  return <input {...checkboxProps} />;
};

const NonNativeCheckbox = (props: NonNativeProps) => {
  const checkboxProps = useCheckbox({ nativeInput: false, ...props });

  return <div {...checkboxProps} />;
};

const GenericCheckbox = <P extends UseCheckboxProps<HTMLDivElement>>(props: P) => {
  const checkboxProps = useCheckbox<HTMLDivElement, P>(props);

  expectTypeOf(checkboxProps.role).toExtend<string | undefined>();

  return <div {...checkboxProps} />;
};

const getCheckbox = () => screen.getByRole('checkbox');

const Toggle = () => {
  const [disabled, setDisabled] = useState(false);

  return (
    <>
      <NonNativeCheckbox disabled={disabled} focusable>
        Pro plan
      </NonNativeCheckbox>
      <button onClick={() => setDisabled((value) => !value)} type="button">
        Toggle disabled
      </button>
    </>
  );
};

const pressSpace = (element: HTMLElement) => {
  fireEvent.keyDown(element, { key: ' ' });
  fireEvent.keyUp(element, { key: ' ' });
};

// Spread, because the linter takes a literal `undefined` in these attributes for a mistake.
const undefinedAriaInvalid = { 'aria-invalid': undefined };
const undefinedRole = { role: undefined };

describe('useCheckbox', () => {
  describe('with a native <input> (default)', () => {
    it('adds type="checkbox" and no role, aria-checked or data-state', () => {
      render(<NativeCheckbox aria-label="Accept" />);
      const checkbox = getCheckbox();

      expect(checkbox).toHaveProperty('type', 'checkbox');
      expect(checkbox.hasAttribute('role')).toBe(false);
      expect(checkbox.hasAttribute('aria-checked')).toBe(false);
      expect(checkbox.hasAttribute('data-state')).toBe(false);
    });

    it('still calls the consumer keyboard handlers', () => {
      const onKeyDown = vi.fn();
      render(<NativeCheckbox aria-label="Accept" onKeyDown={onKeyDown} />);

      fireEvent.keyDown(getCheckbox(), { key: 'a' });

      expect(onKeyDown).toHaveBeenCalledTimes(1);
    });
  });

  describe('with a non-native element (nativeInput: false)', () => {
    it('adds role="checkbox", aria-checked, data-state and tabIndex 0', () => {
      render(<NonNativeCheckbox>Pro plan</NonNativeCheckbox>);
      const checkbox = screen.getByRole('checkbox', { name: 'Pro plan' });

      expect(checkbox.getAttribute('aria-checked')).toBe('false');
      expect(checkbox.getAttribute('data-state')).toBe('unchecked');
      expect(checkbox.tabIndex).toBe(0);
      expect(checkbox.hasAttribute('type')).toBe(false);
    });

    it('toggles on click and calls onCheckedChange (uncontrolled)', () => {
      const onCheckedChange = vi.fn();
      render(<NonNativeCheckbox onCheckedChange={onCheckedChange}>Pro plan</NonNativeCheckbox>);
      const checkbox = getCheckbox();

      fireEvent.click(checkbox);

      expect(checkbox.getAttribute('aria-checked')).toBe('true');
      expect(checkbox.getAttribute('data-state')).toBe('checked');
      expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());

      fireEvent.click(checkbox);

      expect(checkbox.getAttribute('aria-checked')).toBe('false');
    });

    it('starts with defaultChecked', () => {
      render(<NonNativeCheckbox defaultChecked>Pro plan</NonNativeCheckbox>);

      expect(getCheckbox().getAttribute('aria-checked')).toBe('true');
    });

    it('follows the checked prop (controlled)', () => {
      const onCheckedChange = vi.fn();
      const { rerender } = render(
        <NonNativeCheckbox checked={false} onCheckedChange={onCheckedChange}>
          Pro plan
        </NonNativeCheckbox>,
      );
      const checkbox = getCheckbox();

      fireEvent.click(checkbox);

      expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
      expect(checkbox.getAttribute('aria-checked')).toBe('false');

      rerender(
        <NonNativeCheckbox checked onCheckedChange={onCheckedChange}>
          Pro plan
        </NonNativeCheckbox>,
      );

      expect(checkbox.getAttribute('aria-checked')).toBe('true');
    });

    it('exposes indeterminate as aria-checked="mixed" and data-state="indeterminate"', () => {
      render(<NonNativeCheckbox indeterminate>All</NonNativeCheckbox>);
      const checkbox = getCheckbox();

      expect(checkbox.getAttribute('aria-checked')).toBe('mixed');
      expect(checkbox.getAttribute('data-state')).toBe('indeterminate');
      expect(checkbox.hasAttribute('data-indeterminate')).toBe(false);
    });

    it('from the mixed state, the next state is the opposite of checked (as a native input)', () => {
      const onCheckedChange = vi.fn();
      render(
        <NonNativeCheckbox checked={false} indeterminate onCheckedChange={onCheckedChange}>
          All
        </NonNativeCheckbox>,
      );

      fireEvent.click(getCheckbox());

      expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
    });

    it('toggles when a descendant is clicked', () => {
      const onCheckedChange = vi.fn();
      render(
        <NonNativeCheckbox onCheckedChange={onCheckedChange}>
          <span data-testid="child">Pro plan</span>
        </NonNativeCheckbox>,
      );

      fireEvent.click(screen.getByTestId('child'));

      expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
    });

    it('lets the consumer name it with aria-label', () => {
      render(<NonNativeCheckbox aria-label="Custom name">Pro plan</NonNativeCheckbox>);

      expect(screen.getByRole('checkbox', { name: 'Custom name' })).toBeDefined();
    });

    it('toggles on Space key up and prevents the page scroll', () => {
      const onCheckedChange = vi.fn();
      render(<NonNativeCheckbox onCheckedChange={onCheckedChange}>Pro plan</NonNativeCheckbox>);
      const checkbox = getCheckbox();
      const keyDown = createEvent.keyDown(checkbox, { key: ' ' });

      fireEvent(checkbox, keyDown);

      expect(keyDown.defaultPrevented).toBe(true);
      expect(onCheckedChange).not.toHaveBeenCalled();

      fireEvent.keyUp(checkbox, { key: ' ' });

      expect(onCheckedChange).toHaveBeenCalledTimes(1);
      expect(checkbox.getAttribute('aria-checked')).toBe('true');
    });

    it('does not toggle on Enter (WAI-ARIA APG checkbox pattern)', () => {
      const onCheckedChange = vi.fn();
      render(<NonNativeCheckbox onCheckedChange={onCheckedChange}>Pro plan</NonNativeCheckbox>);
      const checkbox = getCheckbox();

      fireEvent.keyDown(checkbox, { key: 'Enter' });
      fireEvent.keyUp(checkbox, { key: 'Enter' });

      expect(onCheckedChange).not.toHaveBeenCalled();
    });

    it('does not toggle on Space key up when the key went down elsewhere', () => {
      const onCheckedChange = vi.fn();
      render(<NonNativeCheckbox onCheckedChange={onCheckedChange}>Pro plan</NonNativeCheckbox>);

      fireEvent.keyUp(getCheckbox(), { key: ' ' });

      expect(onCheckedChange).not.toHaveBeenCalled();
    });

    it('does not toggle when the focus leaves between key down and key up', () => {
      const onCheckedChange = vi.fn();
      render(<NonNativeCheckbox onCheckedChange={onCheckedChange}>Pro plan</NonNativeCheckbox>);
      const checkbox = getCheckbox();

      fireEvent.keyDown(checkbox, { key: ' ' });
      fireEvent.blur(checkbox);
      fireEvent.keyUp(checkbox, { key: ' ' });

      expect(onCheckedChange).not.toHaveBeenCalled();
    });

    it('ignores keys from descendants', () => {
      const onCheckedChange = vi.fn();
      render(
        <NonNativeCheckbox onCheckedChange={onCheckedChange}>
          <span data-testid="child">Pro plan</span>
        </NonNativeCheckbox>,
      );

      pressSpace(screen.getByTestId('child'));

      expect(onCheckedChange).not.toHaveBeenCalled();
    });

    it('lets the consumer cancel the change from onKeyDown or onClick', () => {
      const onCheckedChange = vi.fn();
      render(
        <NonNativeCheckbox
          onCheckedChange={onCheckedChange}
          onClick={(event) => event.preventDefault()}
          onKeyDown={(event) => event.preventDefault()}
        >
          Pro plan
        </NonNativeCheckbox>,
      );
      const checkbox = getCheckbox();

      pressSpace(checkbox);
      fireEvent.click(checkbox);

      expect(onCheckedChange).not.toHaveBeenCalled();
      expect(checkbox.getAttribute('aria-checked')).toBe('false');
    });

    describe('when disabled', () => {
      it('does not change, does not call the consumer handlers and is not focusable', () => {
        const onCheckedChange = vi.fn();
        const onClick = vi.fn();
        const onKeyDown = vi.fn();
        render(
          <NonNativeCheckbox
            disabled
            onCheckedChange={onCheckedChange}
            onClick={onClick}
            onKeyDown={onKeyDown}
          >
            Pro plan
          </NonNativeCheckbox>,
        );
        const checkbox = getCheckbox();

        fireEvent.click(checkbox);
        pressSpace(checkbox);

        expect(checkbox.getAttribute('aria-disabled')).toBe('true');
        expect(checkbox.hasAttribute('data-disabled')).toBe(true);
        expect(checkbox.hasAttribute('tabindex')).toBe(false);
        expect(checkbox.getAttribute('aria-checked')).toBe('false');
        expect(onCheckedChange).not.toHaveBeenCalled();
        expect(onClick).not.toHaveBeenCalled();
        expect(onKeyDown).not.toHaveBeenCalled();
      });

      it('prevents the page scroll on Space', () => {
        render(<NonNativeCheckbox disabled>Pro plan</NonNativeCheckbox>);
        const checkbox = getCheckbox();
        const event = createEvent.keyDown(checkbox, { key: ' ' });

        fireEvent(checkbox, event);

        expect(event.defaultPrevented).toBe(true);
      });

      it('with focusable it stays in the tab order', () => {
        render(
          <NonNativeCheckbox disabled focusable>
            Pro plan
          </NonNativeCheckbox>,
        );

        expect(getCheckbox().tabIndex).toBe(0);
      });

      it('does not toggle when it becomes disabled between key down and key up', () => {
        render(<Toggle />);
        const checkbox = getCheckbox();
        const toggleDisabled = screen.getByRole('button');

        fireEvent.keyDown(checkbox, { key: ' ' });
        fireEvent.click(toggleDisabled);
        fireEvent.keyUp(checkbox, { key: ' ' });
        fireEvent.click(toggleDisabled);
        fireEvent.keyUp(checkbox, { key: ' ' });

        expect(checkbox.getAttribute('aria-checked')).toBe('false');
      });
    });
  });

  it('marks the value as invalid', () => {
    render(<NonNativeCheckbox invalid>Pro plan</NonNativeCheckbox>);
    const checkbox = getCheckbox();

    expect(checkbox.getAttribute('aria-invalid')).toBe('true');
    expect(checkbox.hasAttribute('data-invalid')).toBe(true);
  });

  it('lets the consumer override aria-invalid', () => {
    render(<NonNativeCheckbox aria-invalid="grammar">Pro plan</NonNativeCheckbox>);

    expect(getCheckbox().getAttribute('aria-invalid')).toBe('grammar');
  });

  it.each([
    ['a native', <NativeCheckbox {...undefinedAriaInvalid} invalid key="native" />],
    ['a non-native', <NonNativeCheckbox {...undefinedAriaInvalid} invalid key="div" />],
  ])('is announced as invalid with aria-invalid={undefined}, on %s element', (_name, checkbox) => {
    render(checkbox);

    expect(getCheckbox().getAttribute('aria-invalid')).toBe('true');
  });

  it('takes its own tabIndex with tabIndex={undefined}', () => {
    const { rerender } = render(<NonNativeCheckbox tabIndex={undefined} />);

    expect(getCheckbox().getAttribute('tabindex')).toBe('0');

    rerender(<NonNativeCheckbox focusable={false} tabIndex={undefined} />);

    expect(getCheckbox().getAttribute('tabindex')).toBe('-1');
  });

  it('stays out of the tab order with focusable={false} and tabIndex={undefined}, on a native input', () => {
    render(<NativeCheckbox focusable={false} tabIndex={undefined} />);

    expect(getCheckbox().getAttribute('tabindex')).toBe('-1');
  });

  it.each([
    ['a native', <NativeCheckbox focusable={false} key="native" tabIndex={0} />, '0'],
    ['a non-native', <NonNativeCheckbox key="div" tabIndex={-1} />, '-1'],
  ])('keeps the tabIndex it is given over its own, on %s element', (_name, element, tabIndex) => {
    render(element);

    expect(getCheckbox().getAttribute('tabindex')).toBe(tabIndex);
  });

  it('keeps role="checkbox" on a non-native element with role={undefined}', () => {
    render(<NonNativeCheckbox {...undefinedRole} />);

    expect(getCheckbox().getAttribute('role')).toBe('checkbox');
  });

  it('keeps the role it is given over its own', () => {
    render(<NonNativeCheckbox role="menuitemcheckbox" />);

    expect(screen.getByRole('menuitemcheckbox')).toBeTruthy();
  });

  it('types the role it is given, and its own without one', () => {
    const { result: given } = renderHook(() =>
      useCheckbox({ nativeInput: false, role: 'menuitemcheckbox' as const }),
    );
    const { result: own } = renderHook(() => useCheckbox({ nativeInput: false }));
    const { result: optional } = renderHook(() =>
      useCheckbox({ nativeInput: false, ...({} as { role?: 'menuitemcheckbox' }) }),
    );

    render(<div {...given.current} />);

    expect(screen.getByRole('menuitemcheckbox')).toBeTruthy();
    expect(own.current.role).toBe('checkbox');
    expect(optional.current.role).toBe('checkbox');
    expectTypeOf(given.current.role).toEqualTypeOf<'menuitemcheckbox'>();
    expectTypeOf(own.current.role).toEqualTypeOf<'checkbox' | undefined>();
    expectTypeOf(optional.current.role).toEqualTypeOf<
      'checkbox' | 'menuitemcheckbox' | undefined
    >();
  });

  it('types the role of props where only some have one', () => {
    const props = { kind: 'item', role: 'menuitemcheckbox' } as
      | { kind: 'item'; role: 'menuitemcheckbox' }
      | { kind: 'own' };
    const { result } = renderHook(() => useCheckbox({ nativeInput: false, ...props }));

    expect(result.current.role).toBe('menuitemcheckbox');
    expectTypeOf(result.current.role).toEqualTypeOf<'checkbox' | 'menuitemcheckbox' | undefined>();
  });

  it('compiles in a component with generic props', () => {
    render(<GenericCheckbox nativeInput={false} role="menuitemcheckbox" />);

    expect(screen.getByRole('menuitemcheckbox')).toBeTruthy();
  });

  it.each([false, 'grammar'] as const)('keeps aria-invalid={%j} over invalid', (ariaInvalid) => {
    render(<NativeCheckbox aria-invalid={ariaInvalid} invalid />);

    expect(getCheckbox().getAttribute('aria-invalid')).toBe(String(ariaInvalid));
  });

  it.each([
    ['a native', <NativeCheckbox aria-disabled={false} disabled focusable key="native" />],
    ['a non-native', <NonNativeCheckbox aria-disabled={false} disabled focusable key="div" />],
    [
      'a non-native, not focusable',
      <NonNativeCheckbox aria-disabled={false} disabled key="not-focusable" />,
    ],
  ])('is announced as disabled with aria-disabled={false}, on %s element', (_name, checkbox) => {
    render(checkbox);

    expect(getCheckbox().getAttribute('aria-disabled')).toBe('true');
  });

  it.each([
    ['a native', <NativeCheckbox aria-disabled key="native" />],
    ['a non-native', <NonNativeCheckbox aria-disabled key="div" />],
  ])('keeps the aria-disabled it is given while enabled, on %s element', (_name, checkbox) => {
    render(checkbox);

    expect(getCheckbox().getAttribute('aria-disabled')).toBe('true');
    expect(getCheckbox().hasAttribute('data-disabled')).toBe(false);
  });

  it.each([
    ['checked', { checked: true, 'aria-checked': false }, 'true', 'checked'],
    ['unchecked', { checked: false, 'aria-checked': true }, 'false', 'unchecked'],
    ['mixed', { indeterminate: true, 'aria-checked': true }, 'mixed', 'indeterminate'],
  ] as const)(
    'is announced as %s with another aria-checked, on a non-native element',
    (_name, props, ariaChecked, state) => {
      render(<NonNativeCheckbox {...props} />);

      expect(getCheckbox().getAttribute('aria-checked')).toBe(ariaChecked);
      expect(getCheckbox().getAttribute('data-state')).toBe(state);
    },
  );
});
