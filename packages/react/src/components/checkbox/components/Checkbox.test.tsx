import { createEvent, fireEvent, render, screen } from '@testing-library/react';
import { createRef, type MouseEvent, useState } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { Checkbox } from './Checkbox';

const getInput = () => screen.getByRole('checkbox') as HTMLInputElement;

const SelectAll = () => {
  const [checked, setChecked] = useState(false);

  return <Checkbox aria-label="All" checked={checked} indeterminate onCheckedChange={setChecked} />;
};

const Controlled = ({ onCheckedChange }: { onCheckedChange?: (checked: boolean) => void }) => {
  const [checked, setChecked] = useState(false);

  return (
    <Checkbox
      aria-label="Accept"
      checked={checked}
      onCheckedChange={(next) => {
        setChecked(next);
        onCheckedChange?.(next);
      }}
    />
  );
};

describe('Checkbox', () => {
  it('renders a native checkbox input with the base class', () => {
    render(<Checkbox aria-label="Accept" />);

    const checkbox = getInput();

    expect(checkbox.tagName).toBe('INPUT');
    expect(checkbox.type).toBe('checkbox');
    expect(checkbox.classList.contains('jarl-checkbox')).toBe(true);
  });

  it('always renders an <input> and does not support a polymorphic `as` prop', () => {
    // @ts-expect-error `as` is not part of the API: Checkbox always renders an <input>
    render(<Checkbox aria-label="Accept" as="div" />);

    expect(getInput().tagName).toBe('INPUT');
  });

  it('keeps type="checkbox" even if a type is passed', () => {
    // @ts-expect-error `type` is not part of the API
    render(<Checkbox aria-label="Accept" type="radio" />);

    expect(getInput().type).toBe('checkbox');
  });

  describe('with children', () => {
    it('wraps the input and the children in a label that names it', () => {
      render(<Checkbox name="terms">I accept the terms</Checkbox>);

      const checkbox = screen.getByRole('checkbox', { name: 'I accept the terms' });
      const label = checkbox.parentElement as HTMLElement;

      expect(label.tagName).toBe('LABEL');
      expect(label.className).toBe('jarl-checkbox-label');
      expect(label.firstElementChild).toBe(checkbox);
    });

    it('keeps the children together, so a text with links is laid out as one', () => {
      render(
        <Checkbox>
          I accept the <a href="#terms">terms</a> and the <a href="#privacy">privacy policy</a>
        </Checkbox>,
      );
      const checkbox = screen.getByRole('checkbox', {
        name: 'I accept the terms and the privacy policy',
      });
      const text = checkbox.nextElementSibling as HTMLElement;

      expect(text.tagName).toBe('SPAN');
      expect(text.querySelectorAll('a')).toHaveLength(2);
      expect(text.nextSibling).toBeNull();
    });

    it('toggles when the label text is clicked', () => {
      render(<Checkbox>I accept the terms</Checkbox>);

      fireEvent.click(screen.getByText('I accept the terms'));

      expect(getInput().checked).toBe(true);
    });

    it('sends ref, className and the rest of the props to the input, not to the label', () => {
      const ref = createRef<HTMLInputElement>();
      render(
        <Checkbox className="my-class" data-testid="checkbox" id="my-id" ref={ref}>
          Accept
        </Checkbox>,
      );
      const checkbox = screen.getByTestId('checkbox');

      expect(ref.current).toBe(checkbox);
      expect(checkbox.tagName).toBe('INPUT');
      expect(checkbox.className).toBe('jarl-checkbox my-class');
      expect(checkbox.id).toBe('my-id');
      expect((checkbox.parentElement as HTMLElement).attributes).toHaveLength(1);
    });

    it('renders only the input when children are empty', () => {
      const { container } = render(<Checkbox aria-label="Accept">{false}</Checkbox>);

      expect(container.firstElementChild?.tagName).toBe('INPUT');
    });
  });

  it('takes its accessible name from a wrapping label', () => {
    render(
      <label>
        <Checkbox /> Accept the terms
      </label>,
    );

    expect(screen.getByRole('checkbox', { name: 'Accept the terms' })).toBeDefined();
  });

  describe('uncontrolled', () => {
    it('starts with defaultChecked and toggles on click', () => {
      const onChange = vi.fn();
      const onCheckedChange = vi.fn();
      render(
        <Checkbox
          aria-label="Accept"
          defaultChecked
          onChange={onChange}
          onCheckedChange={onCheckedChange}
        />,
      );
      const checkbox = getInput();

      expect(checkbox.checked).toBe(true);

      fireEvent.click(checkbox);

      expect(checkbox.checked).toBe(false);
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onCheckedChange).toHaveBeenCalledWith(false, expect.anything());
    });

    it('submits its value with the form', () => {
      render(
        <form data-testid="form">
          <Checkbox aria-label="Accept" defaultChecked name="terms" value="yes" />
        </form>,
      );

      const data = new FormData(screen.getByTestId('form') as HTMLFormElement);

      expect(data.get('terms')).toBe('yes');
    });
  });

  describe('controlled', () => {
    it('follows the checked prop', () => {
      const onCheckedChange = vi.fn();
      render(<Controlled onCheckedChange={onCheckedChange} />);
      const checkbox = getInput();

      fireEvent.click(checkbox);

      expect(onCheckedChange).toHaveBeenCalledWith(true);
      expect(checkbox.checked).toBe(true);
    });

    it('does not change when the consumer does not update checked', () => {
      render(<Checkbox aria-label="Accept" checked={false} onCheckedChange={() => {}} />);
      const checkbox = getInput();

      fireEvent.click(checkbox);

      expect(checkbox.checked).toBe(false);
    });
  });

  describe('indeterminate', () => {
    it('shows the mixed state in the server-rendered HTML, before hydration', () => {
      const html = renderToString(<Checkbox indeterminate>All</Checkbox>);

      expect(html).toContain('data-indeterminate="true"');
    });

    it('keeps the mixed state after a click that does not re-render', () => {
      render(<Checkbox indeterminate>All</Checkbox>);
      const checkbox = getInput();

      fireEvent.click(checkbox);

      expect(checkbox.checked).toBe(true);
      expect(checkbox.indeterminate).toBe(true);
      expect(checkbox.hasAttribute('data-indeterminate')).toBe(true);
    });

    it('removes data-indeterminate with the prop', () => {
      const { rerender } = render(<Checkbox indeterminate>All</Checkbox>);

      rerender(<Checkbox>All</Checkbox>);

      expect(getInput().hasAttribute('data-indeterminate')).toBe(false);
    });

    it('sets the indeterminate DOM property, not an attribute', () => {
      const { rerender } = render(<Checkbox aria-label="All" indeterminate />);
      const checkbox = getInput();

      expect(checkbox.indeterminate).toBe(true);
      expect(checkbox.hasAttribute('aria-checked')).toBe(false);

      rerender(<Checkbox aria-label="All" indeterminate={false} />);

      expect(checkbox.indeterminate).toBe(false);
    });

    it('keeps indeterminate after a click while the prop is still true', () => {
      render(<SelectAll />);
      const checkbox = getInput();

      fireEvent.click(checkbox);

      expect(checkbox.checked).toBe(true);
      expect(checkbox.indeterminate).toBe(true);
    });
  });

  it('marks the value as invalid with aria-invalid and data-invalid', () => {
    render(<Checkbox aria-label="Accept" invalid />);
    const checkbox = getInput();

    expect(checkbox.getAttribute('aria-invalid')).toBe('true');
    expect(checkbox.hasAttribute('data-invalid')).toBe(true);
  });

  it('lets the consumer cancel the change from onClick', () => {
    const onChange = vi.fn();
    const onCheckedChange = vi.fn();
    render(
      <Checkbox
        aria-label="Accept"
        onChange={onChange}
        onCheckedChange={onCheckedChange}
        onClick={(event) => event.preventDefault()}
      />,
    );
    const checkbox = getInput();

    fireEvent.click(checkbox);

    expect(checkbox.checked).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it.each([{}, { checked: false }])('reports the click after a cancelled one (%o)', (props) => {
    const onCheckedChange = vi.fn();
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());

    render(
      <Checkbox
        aria-label="Accept"
        onCheckedChange={onCheckedChange}
        onClick={onClick}
        {...props}
      />,
    );

    fireEvent.click(getInput());
    fireEvent.click(getInput());
    expect(onCheckedChange).not.toHaveBeenCalled();
    expect(getInput().checked).toBe(false);

    onClick.mockImplementation(() => {});
    fireEvent.click(getInput());
    expect(onCheckedChange.mock.calls.map(([checked]) => checked)).toEqual([true]);
  });

  it.each([false, true])('reports the click after one that writes checked back (%s)', (before) => {
    const onCheckedChange = vi.fn();
    const onClick = vi.fn((event: MouseEvent<HTMLInputElement>) => {
      event.preventDefault();
      event.currentTarget.checked = before;
    });

    render(
      <Checkbox
        aria-label="Accept"
        defaultChecked={before}
        onCheckedChange={onCheckedChange}
        onClick={onClick}
      />,
    );

    fireEvent.click(getInput());
    expect(getInput().checked).toBe(before);

    onClick.mockImplementation(() => {});
    fireEvent.click(getInput());
    expect(onCheckedChange).toHaveBeenCalledExactlyOnceWith(!before, expect.anything());
  });

  it('reports the first click after it was pressed while disabled and focusable', () => {
    const onCheckedChange = vi.fn();
    const { rerender } = render(
      <Checkbox aria-label="Accept" disabled focusable onCheckedChange={onCheckedChange} />,
    );

    fireEvent.click(getInput());
    rerender(<Checkbox aria-label="Accept" onCheckedChange={onCheckedChange} />);
    expect(onCheckedChange).not.toHaveBeenCalled();

    fireEvent.click(getInput());
    expect(getInput().checked).toBe(true);
    expect(onCheckedChange).toHaveBeenCalledExactlyOnceWith(true, expect.anything());
  });

  it('does not report a click that a container cancels', () => {
    const onChange = vi.fn();
    const onCheckedChange = vi.fn();

    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: only cancels the click.
      // biome-ignore lint/a11y/useKeyWithClickEvents: only cancels the click.
      <div onClick={(event) => event.preventDefault()}>
        <Checkbox aria-label="Accept" onChange={onChange} onCheckedChange={onCheckedChange} />
      </div>,
    );

    fireEvent.click(getInput());

    expect(getInput().checked).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it('does not interfere with the native keyboard behavior', () => {
    render(<Checkbox aria-label="Accept" />);
    const checkbox = getInput();
    const event = createEvent.keyDown(checkbox, { key: ' ' });

    fireEvent(checkbox, event);

    expect(event.defaultPrevented).toBe(false);
    expect(checkbox.hasAttribute('role')).toBe(false);
    expect(checkbox.hasAttribute('data-state')).toBe(false);
  });

  describe('when disabled', () => {
    it('uses the disabled attribute and data-disabled, and does not change', () => {
      const onCheckedChange = vi.fn();
      const onClick = vi.fn();
      render(
        <Checkbox
          aria-label="Accept"
          disabled
          onCheckedChange={onCheckedChange}
          onClick={onClick}
        />,
      );
      const checkbox = getInput();

      fireEvent.click(checkbox);

      expect(checkbox.disabled).toBe(true);
      expect(checkbox.hasAttribute('data-disabled')).toBe(true);
      expect(checkbox.checked).toBe(false);
      expect(onClick).not.toHaveBeenCalled();
      expect(onCheckedChange).not.toHaveBeenCalled();
    });

    it('with focusable it uses aria-disabled, can be focused and does not change', () => {
      const onCheckedChange = vi.fn();
      const onClick = vi.fn();
      render(
        <Checkbox
          aria-label="Accept"
          disabled
          focusable
          onCheckedChange={onCheckedChange}
          onClick={onClick}
        />,
      );
      const checkbox = getInput();

      checkbox.focus();
      fireEvent.click(checkbox);

      expect(checkbox.disabled).toBe(false);
      expect(checkbox.getAttribute('aria-disabled')).toBe('true');
      expect(document.activeElement).toBe(checkbox);
      expect(checkbox.checked).toBe(false);
      expect(onClick).not.toHaveBeenCalled();
      expect(onCheckedChange).not.toHaveBeenCalled();
    });
  });

  describe('headless contract', () => {
    it('forwards ref, className and the rest of the props (aria, data, id, name, value)', () => {
      const ref = createRef<HTMLInputElement>();
      render(
        <Checkbox
          aria-label="label"
          className="my-class"
          data-testid="checkbox"
          id="my-id"
          name="terms"
          ref={ref}
          value="yes"
        />,
      );
      const checkbox = screen.getByTestId('checkbox') as HTMLInputElement;

      expect(ref.current).toBe(checkbox);
      expect(checkbox.className).toBe('jarl-checkbox my-class');
      expect(checkbox.id).toBe('my-id');
      expect(checkbox.name).toBe('terms');
      expect(checkbox.value).toBe('yes');
      expect(checkbox.getAttribute('aria-label')).toBe('label');
    });

    it('calls a callback ref with the element and with null on unmount', () => {
      const ref = vi.fn();
      const { unmount } = render(<Checkbox aria-label="Accept" ref={ref} />);

      expect(ref).toHaveBeenLastCalledWith(getInput());

      unmount();

      expect(ref).toHaveBeenLastCalledWith(null);
    });

    it('does not inject any inline style', () => {
      render(<Checkbox aria-label="Accept" />);

      expect(getInput().hasAttribute('style')).toBe(false);
    });
  });
});
