import { fireEvent, render, screen } from '@testing-library/react';
import { createRef, useState } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { Input } from './Input';

const getInput = () => screen.getByRole('textbox') as HTMLInputElement;

const Controlled = ({ onValueChange }: { onValueChange?: (value: string) => void }) => {
  const [value, setValue] = useState('');

  return (
    <Input
      aria-label="Name"
      onValueChange={(next) => {
        setValue(next);
        onValueChange?.(next);
      }}
      value={value}
    />
  );
};

describe('Input', () => {
  it('renders a native text input with the base class', () => {
    render(<Input aria-label="Name" />);

    const input = getInput();

    expect(input.tagName).toBe('INPUT');
    expect(input.type).toBe('text');
    expect(input.className).toBe('jarl-input');
  });

  it("appends the consumer's className", () => {
    render(<Input aria-label="Name" className="custom" />);

    expect(getInput().className).toBe('jarl-input custom');
  });

  it('passes the type through', () => {
    render(<Input aria-label="Email" type="email" />);

    expect(getInput().type).toBe('email');
  });

  it('puts the id on the input, so a label points at it', () => {
    render(
      <>
        <label htmlFor="name">Name</label>
        <Input id="name" />
      </>,
    );

    expect(screen.getByLabelText('Name')).toBe(getInput());
  });

  it('forwards the ref to the input', () => {
    const ref = createRef<HTMLInputElement>();

    render(<Input aria-label="Name" ref={ref} />);

    expect(ref.current).toBe(getInput());
  });

  it('keeps its own value when uncontrolled', () => {
    render(<Input aria-label="Name" defaultValue="Ada" />);

    const input = getInput();

    fireEvent.change(input, { target: { value: 'Grace' } });

    expect(input.value).toBe('Grace');
  });

  it('calls onChange with the event, then onValueChange with the value', () => {
    const calls: string[] = [];
    const onChange = vi.fn(() => calls.push('onChange'));
    const onValueChange = vi.fn(() => calls.push('onValueChange'));

    render(<Input aria-label="Name" onChange={onChange} onValueChange={onValueChange} />);

    fireEvent.change(getInput(), { target: { value: 'Ada' } });

    expect(calls).toEqual(['onChange', 'onValueChange']);
    expect(onValueChange).toHaveBeenCalledWith('Ada', expect.objectContaining({ type: 'change' }));
  });

  it('follows value when controlled', () => {
    const onValueChange = vi.fn();

    render(<Controlled onValueChange={onValueChange} />);

    fireEvent.change(getInput(), { target: { value: 'Ada' } });

    expect(getInput().value).toBe('Ada');
    expect(onValueChange).toHaveBeenCalledWith('Ada');
  });

  it('sets the native disabled attribute and data-disabled', () => {
    render(<Input aria-label="Name" disabled />);

    const input = getInput();

    expect(input.disabled).toBe(true);
    expect(input.hasAttribute('data-disabled')).toBe(true);
    expect(input.hasAttribute('aria-disabled')).toBe(false);
  });

  it('keeps a disabled focusable input focusable but not editable', () => {
    const onValueChange = vi.fn();

    render(<Input aria-label="Name" disabled focusable onValueChange={onValueChange} />);

    const input = getInput();

    expect(input.disabled).toBe(false);
    expect(input.readOnly).toBe(true);
    expect(input.getAttribute('aria-disabled')).toBe('true');
    expect(input.hasAttribute('data-disabled')).toBe(true);

    input.focus();
    expect(document.activeElement).toBe(input);

    fireEvent.change(input, { target: { value: 'Ada' } });
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('calls onKeyDown unless it is disabled', () => {
    const onKeyDown = vi.fn();
    const { rerender } = render(<Input aria-label="Name" onKeyDown={onKeyDown} readOnly />);

    fireEvent.keyDown(getInput(), { key: 'a' });
    expect(onKeyDown).toHaveBeenCalledOnce();

    rerender(<Input aria-label="Name" disabled focusable onKeyDown={onKeyDown} />);

    fireEvent.keyDown(getInput(), { key: 'a' });
    expect(onKeyDown).toHaveBeenCalledOnce();
  });

  it('sets readOnly only when asked', () => {
    const { rerender } = render(<Input aria-label="Name" />);

    expect(getInput().hasAttribute('readonly')).toBe(false);

    rerender(<Input aria-label="Name" readOnly />);

    expect(getInput().readOnly).toBe(true);
    expect(getInput().hasAttribute('data-disabled')).toBe(false);
  });

  it('removes the input from the tab order with focusable={false}', () => {
    render(<Input aria-label="Name" focusable={false} />);

    expect(getInput().tabIndex).toBe(-1);
  });

  it('marks an invalid value with aria-invalid and data-invalid', () => {
    const { rerender } = render(<Input aria-label="Name" />);

    expect(getInput().hasAttribute('aria-invalid')).toBe(false);
    expect(getInput().hasAttribute('data-invalid')).toBe(false);

    rerender(<Input aria-label="Name" invalid />);

    expect(getInput().getAttribute('aria-invalid')).toBe('true');
    expect(getInput().hasAttribute('data-invalid')).toBe(true);
  });

  it('renders the same state on the server', () => {
    const html = renderToString(<Input aria-label="Name" disabled focusable invalid />);

    expect(html).toContain('class="jarl-input"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('data-disabled="true"');
    expect(html).toContain('readOnly=""');
  });

  it('is announced as disabled with aria-disabled={false}', () => {
    render(<Input aria-disabled={false} aria-label="Name" disabled focusable />);

    expect(screen.getByRole('textbox').getAttribute('aria-disabled')).toBe('true');
  });
});
