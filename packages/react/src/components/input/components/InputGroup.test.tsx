import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { createPortal } from 'react-dom';
import { describe, expect, it, vi } from 'vitest';

import { Input } from './Input';
import { InputGroup } from './InputGroup';
import { InputGroupAddon } from './InputGroupAddon';

const getInput = () => screen.getByRole('textbox') as HTMLInputElement;

describe('InputGroup', () => {
  it('renders a div with the base class around the field and its addons', () => {
    render(
      <InputGroup className="custom" data-testid="group">
        <InputGroupAddon className="unit">€</InputGroupAddon>
        <Input aria-label="Price" />
      </InputGroup>,
    );

    const group = screen.getByTestId('group');
    const addon = screen.getByText('€');

    expect(group.tagName).toBe('DIV');
    expect(group.className).toBe('jarl-input-group custom');
    expect(group.hasAttribute('role')).toBe(false);
    expect(addon.className).toBe('jarl-input-group-addon unit');
    expect(group.contains(getInput())).toBe(true);
  });

  it('forwards the refs to its elements', () => {
    const groupRef = createRef<HTMLDivElement>();
    const addonRef = createRef<HTMLDivElement>();
    const inputRef = createRef<HTMLInputElement>();

    render(
      <InputGroup ref={groupRef}>
        <InputGroupAddon ref={addonRef}>€</InputGroupAddon>
        <Input aria-label="Price" ref={inputRef} />
      </InputGroup>,
    );

    expect(groupRef.current?.className).toBe('jarl-input-group');
    expect(addonRef.current?.textContent).toBe('€');
    expect(inputRef.current).toBe(getInput());
  });

  it('moves the focus to the field when a press lands on an addon', () => {
    render(
      <InputGroup>
        <InputGroupAddon>€</InputGroupAddon>
        <Input aria-label="Price" />
      </InputGroup>,
    );

    const event = fireEvent.mouseDown(screen.getByText('€'));

    expect(document.activeElement).toBe(getInput());
    // Cancelled, so the browser does not move the focus away again.
    expect(event).toBe(false);
  });

  it('leaves presses on interactive content alone', () => {
    render(
      <InputGroup>
        <Input aria-label="Search" />
        <InputGroupAddon>
          <button type="button">Go</button>
        </InputGroupAddon>
      </InputGroup>,
    );

    const event = fireEvent.mouseDown(screen.getByRole('button'));

    expect(event).toBe(true);
    expect(document.activeElement).not.toBe(getInput());
  });

  it('moves the focus to the field inside a container that takes focus, such as a dialog', () => {
    render(
      <div tabIndex={-1}>
        <InputGroup>
          <InputGroupAddon>€</InputGroupAddon>
          <Input aria-label="Price" />
        </InputGroup>
      </div>,
    );

    expect(fireEvent.mouseDown(screen.getByText('€'))).toBe(false);
    expect(document.activeElement).toBe(getInput());
  });

  it('keeps the focus in the field when the group is inside its label', () => {
    const onBlur = vi.fn();

    render(
      <label>
        Price
        <InputGroup>
          <InputGroupAddon>€</InputGroupAddon>
          <Input onBlur={onBlur} />
        </InputGroup>
      </label>,
    );

    getInput().focus();

    expect(fireEvent.mouseDown(screen.getByText('€'))).toBe(false);
    expect(document.activeElement).toBe(getInput());
    expect(onBlur).not.toHaveBeenCalled();
  });

  it.each([
    [
      'a popover',
      <div key="popover" popover="manual">
        <p>Help</p>
      </div>,
    ],
    [
      'a native dialog',
      <dialog key="dialog" open>
        <p>Help</p>
      </dialog>,
    ],
    ['a portal', createPortal(<p>Help</p>, document.body)],
    [
      'editable content',
      <span contentEditable="plaintext-only" key="editable" suppressContentEditableWarning>
        <b>Help</b>
      </span>,
    ],
  ])('leaves presses in %s rendered in an addon alone', (_, content) => {
    render(
      <InputGroup>
        <Input aria-label="Coupon" />
        <InputGroupAddon>{content}</InputGroupAddon>
      </InputGroup>,
    );

    expect(fireEvent.mouseDown(screen.getByText('Help'))).toBe(true);
    expect(document.activeElement).not.toBe(getInput());
  });

  it('moves the focus on content that says it is not editable', () => {
    render(
      <InputGroup>
        <InputGroupAddon contentEditable={false}>€</InputGroupAddon>
        <Input aria-label="Price" />
      </InputGroup>,
    );

    fireEvent.mouseDown(screen.getByText('€'));
    expect(document.activeElement).toBe(getInput());
  });

  it('ignores presses with other buttons and presses on a disabled field', () => {
    const { rerender } = render(
      <InputGroup>
        <InputGroupAddon>€</InputGroupAddon>
        <Input aria-label="Price" />
      </InputGroup>,
    );

    fireEvent.mouseDown(screen.getByText('€'), { button: 2 });
    expect(document.activeElement).not.toBe(getInput());

    rerender(
      <InputGroup>
        <InputGroupAddon>€</InputGroupAddon>
        <Input aria-label="Price" disabled />
      </InputGroup>,
    );

    fireEvent.mouseDown(screen.getByText('€'));
    expect(document.activeElement).not.toBe(getInput());
  });

  it("runs the consumer's onMouseDown first, and lets it cancel the focus", () => {
    const onMouseDown = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());

    render(
      <InputGroup onMouseDown={onMouseDown}>
        <InputGroupAddon>€</InputGroupAddon>
        <Input aria-label="Price" />
      </InputGroup>,
    );

    fireEvent.mouseDown(screen.getByText('€'));

    expect(onMouseDown).toHaveBeenCalledOnce();
    expect(document.activeElement).not.toBe(getInput());
  });

  it('works without a field', () => {
    render(
      <InputGroup>
        <InputGroupAddon>€</InputGroupAddon>
      </InputGroup>,
    );

    expect(() => fireEvent.mouseDown(screen.getByText('€'))).not.toThrow();
  });
});
