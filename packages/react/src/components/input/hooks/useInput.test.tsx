import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { InputGroup } from '../components/InputGroup';
import { InputGroupAddon } from '../components/InputGroupAddon';
import { useInput } from './useInput';
import type { UseInputProps } from '../types/Input.types';

const TextArea = (
  props: UseInputProps<HTMLTextAreaElement> & { 'aria-label': string; tabIndex?: number },
) => {
  const inputProps = useInput<HTMLTextAreaElement, typeof props>(props);

  return <textarea {...inputProps} />;
};

const OwnKeyDown = ({ onKeyDown }: Pick<UseInputProps<HTMLTextAreaElement>, 'onKeyDown'>) => (
  <textarea onKeyDown={onKeyDown} {...useInput<HTMLTextAreaElement>({})} />
);

const getTextArea = () => screen.getByRole('textbox') as HTMLTextAreaElement;

// Spread, because the linter takes a literal `aria-invalid={undefined}` for a mistake.
const undefinedAriaInvalid = { 'aria-invalid': undefined };

describe('useInput', () => {
  it('returns the props it does not handle untouched', () => {
    render(<TextArea aria-label="Comment" />);

    expect(getTextArea().getAttribute('aria-label')).toBe('Comment');
  });

  it('leaves an onKeyDown it did not get alone', () => {
    const onKeyDown = vi.fn();

    render(<OwnKeyDown onKeyDown={onKeyDown} />);
    fireEvent.keyDown(getTextArea(), { key: 'a' });

    expect(onKeyDown).toHaveBeenCalledOnce();
  });

  it('works on a textarea: value, disabled and invalid', () => {
    const onValueChange = vi.fn();
    const { rerender } = render(
      <TextArea aria-label="Comment" invalid onValueChange={onValueChange} />,
    );

    fireEvent.change(getTextArea(), { target: { value: 'Hello' } });

    expect(onValueChange).toHaveBeenCalledWith('Hello', expect.anything());
    expect(getTextArea().getAttribute('aria-invalid')).toBe('true');

    rerender(<TextArea aria-label="Comment" disabled />);

    expect(getTextArea().disabled).toBe(true);
  });

  it('merges the consumer ref with the one of the group', () => {
    const ref = createRef<HTMLTextAreaElement>();

    render(
      <InputGroup>
        <InputGroupAddon>Note</InputGroupAddon>
        <TextArea aria-label="Comment" ref={ref} />
      </InputGroup>,
    );

    expect(ref.current).toBe(getTextArea());

    fireEvent.mouseDown(screen.getByText('Note'));

    expect(document.activeElement).toBe(getTextArea());
  });

  it('clears the refs on unmount', () => {
    const ref = createRef<HTMLTextAreaElement>();
    const { unmount } = render(<TextArea aria-label="Comment" ref={ref} />);

    unmount();

    expect(ref.current).toBeNull();
  });

  it('is announced as disabled with aria-disabled={false}', () => {
    render(<TextArea aria-disabled={false} aria-label="Comment" disabled focusable />);

    expect(getTextArea().getAttribute('aria-disabled')).toBe('true');
  });

  it('keeps the aria-disabled it is given while enabled', () => {
    render(<TextArea aria-disabled aria-label="Comment" />);

    expect(getTextArea().getAttribute('aria-disabled')).toBe('true');
    expect(getTextArea().hasAttribute('data-disabled')).toBe(false);
  });

  it('is announced as invalid with aria-invalid={undefined}', () => {
    render(<TextArea {...undefinedAriaInvalid} aria-label="Comment" invalid />);

    expect(getTextArea().getAttribute('aria-invalid')).toBe('true');
  });

  it('stays out of the tab order with focusable={false} and tabIndex={undefined}', () => {
    render(<TextArea aria-label="Comment" focusable={false} tabIndex={undefined} />);

    expect(getTextArea().getAttribute('tabindex')).toBe('-1');
  });

  it('keeps the tabIndex it is given over its own', () => {
    render(<TextArea aria-label="Comment" focusable={false} tabIndex={0} />);

    expect(getTextArea().getAttribute('tabindex')).toBe('0');
  });

  it.each([false, 'grammar'] as const)('keeps aria-invalid={%j} over invalid', (ariaInvalid) => {
    render(<TextArea aria-invalid={ariaInvalid} aria-label="Comment" invalid />);

    expect(getTextArea().getAttribute('aria-invalid')).toBe(String(ariaInvalid));
  });
});
