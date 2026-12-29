import { fireEvent, render, screen } from '@testing-library/react';
import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { InputGroup, InputGroupAddon } from '@/components/input';

import { Textarea } from './Textarea';

const getTextarea = () => screen.getByRole('textbox') as HTMLTextAreaElement;

const Controlled = () => {
  const [value, setValue] = useState('');

  return <Textarea aria-label="Message" onValueChange={setValue} value={value} />;
};

describe('Textarea', () => {
  it('renders a native textarea with its classes and no inline styles', () => {
    render(<Textarea aria-label="Message" data-autogrow rows={3} />);

    const textarea = getTextarea();

    expect(textarea.tagName).toBe('TEXTAREA');
    expect(textarea.className).toBe('jarl-input jarl-textarea');
    expect(textarea.getAttribute('rows')).toBe('3');
    expect(textarea.dataset.autogrow).toBe('true');
    expect(textarea.hasAttribute('style')).toBe(false);
  });

  it("appends the consumer's className and passes the other props through", () => {
    render(
      <Textarea aria-label="Message" className="custom" maxLength={10} style={{ order: 1 }} />,
    );

    expect(getTextarea().className).toBe('jarl-input jarl-textarea custom');
    expect(getTextarea().maxLength).toBe(10);
    expect(getTextarea().style.order).toBe('1');
  });

  it('forwards the ref to the textarea, also inside an InputGroup', () => {
    const ref = createRef<HTMLTextAreaElement>();

    render(
      <InputGroup>
        <Textarea aria-label="Message" ref={ref} />
      </InputGroup>,
    );

    expect(ref.current).toBe(getTextarea());
  });

  it('calls onChange with the event, then onValueChange with the value', () => {
    const calls: unknown[] = [];

    render(
      <Textarea
        aria-label="Message"
        onChange={(event) => calls.push(event.type)}
        onValueChange={(value) => calls.push(value)}
      />,
    );

    fireEvent.change(getTextarea(), { target: { value: 'One\nTwo' } });

    expect(calls).toEqual(['change', 'One\nTwo']);
  });

  it('follows the value when controlled', () => {
    render(<Controlled />);

    fireEvent.change(getTextarea(), { target: { value: 'Hello' } });

    expect(getTextarea().value).toBe('Hello');
  });

  it('is not edited and calls nothing while disabled, also when it stays focusable', () => {
    const onValueChange = vi.fn();
    const onKeyDown = vi.fn();

    render(
      <Textarea
        aria-label="Message"
        disabled
        focusable
        onKeyDown={onKeyDown}
        onValueChange={onValueChange}
      />,
    );

    fireEvent.keyDown(getTextarea(), { key: 'a' });
    fireEvent.change(getTextarea(), { target: { value: 'a' } });

    expect(getTextarea().disabled).toBe(false);
    expect(getTextarea().readOnly).toBe(true);
    expect(getTextarea().getAttribute('aria-disabled')).toBe('true');
    expect(getTextarea().dataset.disabled).toBe('true');
    expect(onKeyDown).not.toHaveBeenCalled();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('takes the focus from a press on its InputGroup', () => {
    render(
      <InputGroup>
        <Textarea aria-label="Message" />
        <InputGroupAddon data-placement="bottom">0/200</InputGroupAddon>
      </InputGroup>,
    );

    fireEvent.mouseDown(screen.getByText('0/200'));

    expect(document.activeElement).toBe(getTextarea());
  });
});
