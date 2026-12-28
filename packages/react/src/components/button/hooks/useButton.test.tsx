import { createEvent, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { type ComponentProps, type PointerEvent, useState } from 'react';
import { describe, expect, expectTypeOf, it, vi } from 'vitest';

import { useButton } from './useButton';
import type { UseButtonProps } from '../types/Button.types';

type NativeProps = UseButtonProps & Omit<ComponentProps<'button'>, keyof UseButtonProps>;
type NonNativeProps = UseButtonProps & Omit<ComponentProps<'div'>, keyof UseButtonProps>;

const NativeButton = (props: NativeProps) => {
  const buttonProps = useButton(props);

  return <button {...buttonProps} />;
};

const NonNativeButton = (props: NonNativeProps) => {
  const buttonProps = useButton({ nativeButton: false, ...props });

  return <div {...buttonProps} />;
};

const GenericButton = <P extends UseButtonProps>(props: P) => {
  const buttonProps = useButton(props);

  expectTypeOf(buttonProps.role).toExtend<string | undefined>();

  return <div {...buttonProps} />;
};

// Disables itself when activated, as in the loading state. "Done" ends the loading.
const LoadingButton = () => {
  const [loading, setLoading] = useState(false);

  return (
    <>
      <NonNativeButton disabled={loading} focusable onClick={() => setLoading(true)}>
        Save
      </NonNativeButton>
      <button onClick={() => setLoading(false)} type="button">
        Done
      </button>
    </>
  );
};

// Spread, because the linter takes a literal `role={undefined}` for a mistake.
const undefinedRole = { role: undefined };

describe('useButton', () => {
  describe('with a native <button> (default)', () => {
    it('adds type="button" and respects an explicit type', () => {
      render(
        <>
          <NativeButton data-testid="default" />
          <NativeButton data-testid="submit" type="submit" />
        </>,
      );

      expect(screen.getByTestId('default')).toHaveProperty('type', 'button');
      expect(screen.getByTestId('submit')).toHaveProperty('type', 'submit');
    });

    it('adds no role and no keyboard logic: the browser handles it', () => {
      render(<NativeButton>Click</NativeButton>);
      const button = screen.getByRole('button');

      for (const key of ['Enter', ' ']) {
        const event = createEvent.keyDown(button, { key });
        fireEvent(button, event);

        expect(event.defaultPrevented).toBe(false);
      }

      expect(button.hasAttribute('role')).toBe(false);
      expect(button.hasAttribute('data-active')).toBe(false);
    });

    it('still calls the consumer keyboard handlers', () => {
      const onKeyDown = vi.fn();
      render(<NativeButton onKeyDown={onKeyDown}>Click</NativeButton>);

      fireEvent.keyDown(screen.getByRole('button'), { key: 'a' });

      expect(onKeyDown).toHaveBeenCalledTimes(1);
    });
  });

  describe('with a non-native element (nativeButton: false)', () => {
    it('adds role="button" and tabIndex 0', () => {
      render(<NonNativeButton>Click</NonNativeButton>);
      const button = screen.getByRole('button');

      expect(button.tagName).toBe('DIV');
      expect(button.getAttribute('tabindex')).toBe('0');
    });

    it('takes its own role with role={undefined}', () => {
      render(<NonNativeButton {...undefinedRole}>Click</NonNativeButton>);

      expect(screen.getByText('Click').getAttribute('role')).toBe('button');
    });

    it('keeps the role it is given over its own', () => {
      render(<NonNativeButton role="menuitem">Click</NonNativeButton>);

      expect(screen.getByText('Click').getAttribute('role')).toBe('menuitem');
    });

    it('does not add a type attribute', () => {
      render(<NonNativeButton>Click</NonNativeButton>);

      expect(screen.getByRole('button').hasAttribute('type')).toBe(false);
    });

    it('activates with Enter on key down', () => {
      const onClick = vi.fn();
      render(<NonNativeButton onClick={onClick}>Click</NonNativeButton>);
      const button = screen.getByRole('button');

      fireEvent.keyDown(button, { key: 'Enter' });

      expect(onClick).toHaveBeenCalledTimes(1);
      expect(button.hasAttribute('data-active')).toBe(true);

      fireEvent.keyUp(button, { key: 'Enter' });

      expect(onClick).toHaveBeenCalledTimes(1);
      expect(button.hasAttribute('data-active')).toBe(false);
    });

    it('activates with Space on key up and prevents scrolling on key down', () => {
      const onClick = vi.fn();
      render(<NonNativeButton onClick={onClick}>Click</NonNativeButton>);
      const button = screen.getByRole('button');
      const keyDown = createEvent.keyDown(button, { key: ' ' });

      fireEvent(button, keyDown);

      expect(keyDown.defaultPrevented).toBe(true);
      expect(onClick).not.toHaveBeenCalled();
      expect(button.hasAttribute('data-active')).toBe(true);

      fireEvent.keyUp(button, { key: ' ' });

      expect(onClick).toHaveBeenCalledTimes(1);
      expect(button.hasAttribute('data-active')).toBe(false);
    });

    it('ignores a Space key up that did not start with a key down on the element', () => {
      const onClick = vi.fn();
      render(<NonNativeButton onClick={onClick}>Click</NonNativeButton>);
      const button = screen.getByRole('button');

      fireEvent.keyUp(button, { key: ' ' });

      expect(onClick).not.toHaveBeenCalled();
    });

    it('cancels a pending Space press when the element loses focus', () => {
      const onClick = vi.fn();
      render(<NonNativeButton onClick={onClick}>Click</NonNativeButton>);
      const button = screen.getByRole('button');

      fireEvent.keyDown(button, { key: ' ' });
      fireEvent.blur(button);
      fireEvent.keyUp(button, { key: ' ' });

      expect(onClick).not.toHaveBeenCalled();
    });

    it('removes data-active on blur', () => {
      render(<NonNativeButton>Click</NonNativeButton>);
      const button = screen.getByRole('button');

      fireEvent.keyDown(button, { key: ' ' });
      fireEvent.blur(button);

      expect(button.hasAttribute('data-active')).toBe(false);
    });

    it('ignores keyboard events coming from a child', () => {
      const onClick = vi.fn();
      render(
        <NonNativeButton onClick={onClick}>
          <input aria-label="child" />
        </NonNativeButton>,
      );

      fireEvent.keyDown(screen.getByLabelText('child'), { key: 'Enter' });

      expect(onClick).not.toHaveBeenCalled();
    });

    it('lets the consumer cancel the activation with preventDefault', () => {
      const onClick = vi.fn();
      render(
        <NonNativeButton onClick={onClick} onKeyDown={(event) => event.preventDefault()}>
          Click
        </NonNativeButton>,
      );

      fireEvent.keyDown(screen.getByRole('button'), { key: 'Enter' });

      expect(onClick).not.toHaveBeenCalled();
    });

    it('ends the press when the consumer cancels it on key up', () => {
      const onClick = vi.fn();
      render(
        <NonNativeButton onClick={onClick} onKeyUp={(event) => event.preventDefault()}>
          Click
        </NonNativeButton>,
      );
      const button = screen.getByRole('button');

      fireEvent.keyDown(button, { key: ' ' });
      expect(button.hasAttribute('data-active')).toBe(true);

      fireEvent.keyUp(button, { key: ' ' });
      expect(button.hasAttribute('data-active')).toBe(false);
      expect(onClick).not.toHaveBeenCalled();
    });

    it('when disabled it has aria-disabled and is not activated with the keyboard', () => {
      const onClick = vi.fn();
      render(
        <NonNativeButton disabled onClick={onClick}>
          Click
        </NonNativeButton>,
      );
      const button = screen.getByRole('button');

      fireEvent.keyDown(button, { key: 'Enter' });
      fireEvent.keyDown(button, { key: ' ' });
      fireEvent.keyUp(button, { key: ' ' });

      expect(button.getAttribute('aria-disabled')).toBe('true');
      expect(button.hasAttribute('data-disabled')).toBe(true);
      expect(onClick).not.toHaveBeenCalled();
    });

    it('when disabled and focusable, Space does not scroll the page', () => {
      render(
        <NonNativeButton disabled focusable>
          Click
        </NonNativeButton>,
      );
      const button = screen.getByRole('button');
      const keyDown = createEvent.keyDown(button, { key: ' ' });

      fireEvent(button, keyDown);

      expect(keyDown.defaultPrevented).toBe(true);
    });

    it('when disabled, it does not call the consumer keyboard handlers', () => {
      const onKeyDown = vi.fn();
      const onKeyUp = vi.fn();
      render(
        <NonNativeButton disabled focusable onKeyDown={onKeyDown} onKeyUp={onKeyUp}>
          Click
        </NonNativeButton>,
      );
      const button = screen.getByRole('button');

      fireEvent.keyDown(button, { key: 'Enter' });
      fireEvent.keyUp(button, { key: 'Enter' });

      expect(onKeyDown).not.toHaveBeenCalled();
      expect(onKeyUp).not.toHaveBeenCalled();
    });

    it('ends the press when Enter disables it and is released while disabled (loading state)', () => {
      render(<LoadingButton />);
      const button = screen.getByText('Save');

      fireEvent.keyDown(button, { key: 'Enter' });

      expect(button.hasAttribute('data-disabled')).toBe(true);

      fireEvent.keyUp(button, { key: 'Enter' });
      fireEvent.click(screen.getByText('Done'));

      expect(button.hasAttribute('data-disabled')).toBe(false);
      expect(button.hasAttribute('data-active')).toBe(false);
    });
  });

  it('types the press handlers as missing, since they are while disabled', () => {
    const { result } = renderHook(() => useButton({ disabled: true, onPointerDown: vi.fn() }));

    // @ts-expect-error It may be undefined.
    expect(() => result.current.onPointerDown({} as PointerEvent<HTMLElement>)).toThrow();
  });

  it('types the role it is given, and its own without one', () => {
    const { result: given } = renderHook(() =>
      useButton({ nativeButton: false, role: 'menuitem' as const }),
    );
    const { result: own } = renderHook(() => useButton({ nativeButton: false }));
    const { result: optional } = renderHook(() =>
      useButton({ nativeButton: false, ...({} as { role?: 'menuitem' }) }),
    );

    render(<div {...given.current} />);

    expect(screen.getByRole('menuitem')).toBeTruthy();
    expect(own.current.role).toBe('button');
    expect(optional.current.role).toBe('button');
    expectTypeOf(given.current.role).toEqualTypeOf<'menuitem'>();
    expectTypeOf(own.current.role).toEqualTypeOf<'button' | undefined>();
    expectTypeOf(optional.current.role).toEqualTypeOf<'button' | 'menuitem' | undefined>();
  });

  it('types the role of props where only some have one', () => {
    const props = { kind: 'item', role: 'menuitem' } as
      | { kind: 'item'; role: 'menuitem' }
      | { kind: 'own' };
    const { result } = renderHook(() => useButton({ nativeButton: false, ...props }));

    expect(result.current.role).toBe('menuitem');
    expectTypeOf(result.current.role).toEqualTypeOf<'button' | 'menuitem' | undefined>();
  });

  it('compiles in a component with generic props', () => {
    render(<GenericButton nativeButton={false} role="menuitem" />);

    expect(screen.getByRole('menuitem')).toBeTruthy();
  });

  it('keeps the tabIndex it is given over its own', () => {
    render(
      <>
        <NativeButton focusable={false} tabIndex={undefined} />
        <NativeButton focusable={false} tabIndex={0} />
      </>,
    );
    const [first, second] = screen.getAllByRole('button');

    expect(first?.tabIndex).toBe(-1);
    expect(second?.tabIndex).toBe(0);
  });

  it('keeps the data-disabled it is given, for a disabled part that renders it', () => {
    const { rerender } = render(<NativeButton data-disabled />);
    const button = screen.getByRole('button');

    expect(button.getAttribute('data-disabled')).toBe('true');

    rerender(<NativeButton data-disabled={false} />);
    expect(button.hasAttribute('data-disabled')).toBe(false);
  });

  it.each([
    ['a native', NativeButton],
    ['a non-native', NonNativeButton],
  ])('is announced as disabled with aria-disabled={false}, on %s element', (_name, Component) => {
    render(
      <Component aria-disabled={false} disabled focusable>
        Save
      </Component>,
    );

    expect(screen.getByRole('button').getAttribute('aria-disabled')).toBe('true');
  });

  it('is announced as disabled with aria-disabled={false}, on a non-native element with no focusable', () => {
    render(
      <NonNativeButton aria-disabled={false} disabled>
        Save
      </NonNativeButton>,
    );

    expect(screen.getByRole('button').getAttribute('aria-disabled')).toBe('true');
  });

  it('keeps the aria-disabled it is given while enabled', () => {
    render(<NativeButton aria-disabled>Save</NativeButton>);

    const button = screen.getByRole('button');

    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(button.hasAttribute('data-disabled')).toBe(false);
  });

  it('returns the rest of the props untouched', () => {
    render(<NonNativeButton aria-label="label" data-color="blue" id="my-id" />);
    const button = screen.getByRole('button');

    expect(button.getAttribute('aria-label')).toBe('label');
    expect(button.getAttribute('data-color')).toBe('blue');
    expect(button.id).toBe('my-id');
  });
});
