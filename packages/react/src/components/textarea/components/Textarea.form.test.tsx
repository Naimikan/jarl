import { fireEvent, render, screen } from '@testing-library/react';
import { type ChangeEvent, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Textarea } from './Textarea';

const getForm = () => screen.getByTestId('form') as HTMLFormElement;
const getTextarea = (name = 'Notes') =>
  screen.getByRole('textbox', { name }) as HTMLTextAreaElement;

/** A library that gives a value and an `onChange(value)`. */
const ControllerLike = () => {
  const [value, setValue] = useState('');

  return (
    <>
      <Textarea aria-label="Notes" name="notes" onValueChange={setValue} value={value} />
      <output data-testid="value">{value}</output>
    </>
  );
};

describe('Textarea in forms', () => {
  // A disabled one is left out: in the browser tests, because happy-dom sends it.
  it('sends its value, also when it is disabled but focusable', () => {
    render(
      <form data-testid="form">
        <Textarea aria-label="Notes" defaultValue="One" name="notes" />
        <Textarea aria-label="Focusable" defaultValue="y" disabled focusable name="focusable" />
      </form>,
    );

    const data = new FormData(getForm());

    expect(data.get('notes')).toBe('One');
    expect(data.get('focusable')).toBe('y');
  });

  it('goes back to defaultValue on form.reset()', () => {
    render(
      <form data-testid="form">
        <Textarea aria-label="Notes" defaultValue="One" name="notes" />
      </form>,
    );

    fireEvent.change(getTextarea(), { target: { value: 'Two' } });
    getForm().reset();

    expect(getTextarea().value).toBe('One');
  });

  it('takes part in constraint validation with required', () => {
    render(
      <form data-testid="form">
        <Textarea aria-label="Notes" name="notes" required />
      </form>,
    );

    expect(getForm().checkValidity()).toBe(false);

    fireEvent.change(getTextarea(), { target: { value: 'One' } });

    expect(getForm().checkValidity()).toBe(true);
  });

  it('works with a register-style field: ref, native events and a value written from outside', () => {
    const ref = vi.fn();
    const onBlur = vi.fn();
    const names: string[] = [];

    render(
      <Textarea
        aria-label="Notes"
        name="notes"
        onBlur={onBlur}
        onChange={(event: ChangeEvent<HTMLTextAreaElement>) => names.push(event.target.name)}
        ref={ref}
      />,
    );

    fireEvent.change(getTextarea(), { target: { value: 'One' } });
    fireEvent.blur(getTextarea());

    const [element] = ref.mock.calls[0] as [HTMLTextAreaElement];

    element.value = 'Two';

    expect(names).toEqual(['notes']);
    expect(onBlur).toHaveBeenCalledWith(expect.objectContaining({ type: 'blur' }));
    expect(getTextarea().value).toBe('Two');
  });

  it('works with a Controller-style field (value and onChange(value))', () => {
    render(<ControllerLike />);

    fireEvent.change(getTextarea(), { target: { value: 'One' } });

    expect(getTextarea().value).toBe('One');
    expect(screen.getByTestId('value').textContent).toBe('One');
  });
});
