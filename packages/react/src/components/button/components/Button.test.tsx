import { createEvent, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Button } from './Button';

describe('Button', () => {
  it('renders a button with the base class and type="button" by default', () => {
    render(<Button>Click</Button>);

    const button = screen.getByRole('button', { name: 'Click' });

    expect(button.tagName).toBe('BUTTON');
    expect(button).toHaveProperty('type', 'button');
    expect(button.classList.contains('jarl-button')).toBe(true);
  });

  it('always renders a <button> and does not support a polymorphic `as` prop', () => {
    // @ts-expect-error `as` is not part of the API: Button always renders a <button>
    render(<Button as="div">Click</Button>);

    expect(screen.getByRole('button').tagName).toBe('BUTTON');
  });

  it('respects an explicit type', () => {
    render(<Button type="submit">Submit</Button>);

    expect(screen.getByRole('button')).toHaveProperty('type', 'submit');
  });

  it('calls onClick', () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Click</Button>);

    fireEvent.click(screen.getByRole('button'));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does not interfere with the native keyboard behavior', () => {
    render(<Button>Click</Button>);
    const button = screen.getByRole('button');

    for (const key of ['Enter', ' ']) {
      const event = createEvent.keyDown(button, { key });
      fireEvent(button, event);

      expect(event.defaultPrevented).toBe(false);
    }
  });

  it('does not expose data-active (that is what :active is for)', () => {
    render(<Button>Click</Button>);
    const button = screen.getByRole('button');

    fireEvent.keyDown(button, { key: ' ' });

    expect(button.hasAttribute('data-active')).toBe(false);
  });

  describe('when disabled', () => {
    it('uses the disabled attribute and data-disabled, and does not call onClick', () => {
      const onClick = vi.fn();
      render(
        <Button disabled onClick={onClick}>
          Click
        </Button>,
      );
      const button = screen.getByRole('button');

      fireEvent.click(button);

      expect(button).toHaveProperty('disabled', true);
      expect(button.hasAttribute('data-disabled')).toBe(true);
      expect(onClick).not.toHaveBeenCalled();
    });

    it('with focusable it uses aria-disabled, can still be focused and does not call onClick', () => {
      const onClick = vi.fn();
      render(
        <Button disabled focusable onClick={onClick}>
          Click
        </Button>,
      );
      const button = screen.getByRole('button');

      button.focus();
      fireEvent.click(button);

      expect(button).toHaveProperty('disabled', false);
      expect(button.getAttribute('aria-disabled')).toBe('true');
      expect(document.activeElement).toBe(button);
      expect(onClick).not.toHaveBeenCalled();
    });

    it('with focusable it cancels the default action of the click (does not submit forms)', () => {
      render(
        <Button disabled focusable type="submit">
          Submit
        </Button>,
      );
      const button = screen.getByRole('button');
      const event = createEvent.click(button);

      fireEvent(button, event);

      expect(event.defaultPrevented).toBe(true);
    });

    it('with focusable its clicks do not reach a container, as with the native attribute', () => {
      const onClick = vi.fn();

      render(
        // biome-ignore lint/a11y/noStaticElementInteractions: stands for a clickable card.
        // biome-ignore lint/a11y/useKeyWithClickEvents: stands for a clickable card.
        <div onClick={onClick}>
          <Button disabled focusable>
            Click
          </Button>
        </div>,
      );

      fireEvent.click(screen.getByRole('button'));

      expect(onClick).not.toHaveBeenCalled();
    });

    it('with focusable it runs no press handlers, but keeps hover, focus and the end of a press', () => {
      const press = vi.fn();
      const other = vi.fn();

      render(
        <Button
          disabled
          focusable
          onBlur={other}
          onDoubleClick={press}
          onFocus={other}
          onMouseDown={press}
          onPointerDown={press}
          onPointerEnter={other}
          onPointerUp={other}
          onTouchStart={press}
        >
          Click
        </Button>,
      );
      const button = screen.getByRole('button');

      fireEvent.pointerDown(button);
      fireEvent.mouseDown(button);
      fireEvent.touchStart(button);
      fireEvent.doubleClick(button);
      expect(press).not.toHaveBeenCalled();

      fireEvent.pointerEnter(button);
      fireEvent.focus(button);
      fireEvent.blur(button);
      fireEvent.pointerUp(button);
      expect(other).toHaveBeenCalledTimes(4);
    });
  });

  describe('headless contract', () => {
    it('forwards ref, className and the rest of the props (aria, data, id)', () => {
      const ref = createRef<HTMLButtonElement>();
      render(
        <Button
          aria-label="label"
          className="my-class"
          data-color="blue"
          data-testid="button"
          id="my-id"
          ref={ref}
        >
          Click
        </Button>,
      );
      const button = screen.getByTestId('button');

      expect(ref.current).toBe(button);
      expect(button.className).toBe('jarl-button my-class');
      expect(button.id).toBe('my-id');
      expect(button.getAttribute('aria-label')).toBe('label');
      expect(button.getAttribute('data-color')).toBe('blue');
    });

    it('does not inject any inline style', () => {
      render(<Button>Click</Button>);

      expect(screen.getByRole('button').hasAttribute('style')).toBe(false);
    });
  });
});
