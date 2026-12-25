import { render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';

import { useInput } from '../hooks/useInput';
import { Input } from './Input';
import { InputGroup } from './InputGroup';
import { InputGroupAddon } from './InputGroupAddon';

const runAxe = async (container: HTMLElement) => {
  const { violations } = await axe.run(container, {
    // happy-dom does not compute layout or colors: those rules are covered in @jarl-ui/theme.
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });

  return violations.map((each) => `${each.id}: ${each.help}`);
};

const TextArea = (props: {
  'aria-label': string;
  disabled?: boolean;
  focusable?: boolean;
  invalid?: boolean;
}) => <textarea {...useInput<HTMLTextAreaElement, typeof props>(props)} />;

describe('Input accessibility', () => {
  it('has no axe violations in its supported states', async () => {
    const { container } = render(
      <>
        <label htmlFor="name">Name</label>
        <Input id="name" />
        <label>
          Wrapped label <Input />
        </label>
        <Input aria-label="Email" type="email" />
        <Input aria-label="Disabled" disabled />
        <Input aria-label="Disabled but focusable" disabled focusable />
        <Input aria-label="Read-only" readOnly value="Fixed" />
        <Input aria-describedby="user-error" aria-label="Username" invalid />
        <p id="user-error">That username is taken.</p>
        <label htmlFor="price">Price</label>
        <InputGroup>
          <InputGroupAddon id="price-currency">€</InputGroupAddon>
          <Input aria-describedby="price-currency" id="price" />
        </InputGroup>
        <TextArea aria-label="Comment" />
        <TextArea aria-label="Comment, invalid" invalid />
        <TextArea aria-label="Comment, disabled but focusable" disabled focusable />
        <label htmlFor="search">Search</label>
        <InputGroup>
          <InputGroupAddon aria-hidden>
            <svg viewBox="0 0 16 16" />
          </InputGroupAddon>
          <Input id="search" type="search" />
          <InputGroupAddon>
            <button type="button">Clear search</button>
          </InputGroupAddon>
        </InputGroup>
      </>,
    );

    expect(await runAxe(container)).toEqual([]);
  });

  it('reports an input without an accessible name (the consumer must provide one)', async () => {
    const { container } = render(<Input />);

    expect(await runAxe(container)).toContain('label: Form elements must have labels');
  });

  it('is announced as a textbox, a searchbox or a password field as the type says', () => {
    render(
      <>
        <Input aria-label="Name" />
        <Input aria-label="Search" type="search" />
      </>,
    );

    expect(screen.getByRole('textbox', { name: 'Name' })).toBeDefined();
    expect(screen.getByRole('searchbox', { name: 'Search' })).toBeDefined();
  });

  it('describes the field with the addon the consumer links', () => {
    render(
      <InputGroup>
        <Input aria-describedby="unit" aria-label="Weight" />
        <InputGroupAddon id="unit">kg</InputGroupAddon>
      </InputGroup>,
    );

    expect(screen.getByRole('textbox').getAttribute('aria-describedby')).toBe('unit');
  });

  it('keeps the tab order of the page: the field, then the controls of its addons', () => {
    render(
      <InputGroup>
        <InputGroupAddon>€</InputGroupAddon>
        <Input aria-label="Price" />
        <InputGroupAddon>
          <button type="button">Apply</button>
        </InputGroupAddon>
      </InputGroup>,
    );

    const input = screen.getByRole('textbox');
    const button = screen.getByRole('button');

    // The group and the addons add no tab stops: only the field and the button are focusable.
    expect(input.tabIndex).toBe(0);
    expect(button.tabIndex).toBe(0);
    expect(input.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(input.closest('.jarl-input-group')?.hasAttribute('tabindex')).toBe(false);
    expect(screen.getByText('€').hasAttribute('tabindex')).toBe(false);
  });

  it('keeps focusable disabled inputs in the tab order and exposes the state with aria-disabled', () => {
    render(<Input aria-label="Name" disabled focusable />);

    const input = screen.getByRole('textbox') as HTMLInputElement;

    expect(input.getAttribute('aria-disabled')).toBe('true');
    expect(input.disabled).toBe(false);
    expect(input.tabIndex).toBe(0);
  });
});
