import { render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';

import { Button } from '@/components/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/field';
import { InputGroup, InputGroupAddon } from '@/components/input';

import { Textarea } from './Textarea';

const runAxe = async (container: HTMLElement) => {
  const { violations } = await axe.run(container, {
    // happy-dom does not compute layout or colors: those rules are covered in @jarl-ui/theme.
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });

  return violations.map((each) => `${each.id}: ${each.help}`);
};

const textOf = (ids: string | null) =>
  ids?.split(' ').map((id) => document.getElementById(id)?.textContent);

describe('Textarea accessibility', () => {
  it('has no axe violations in its supported states', async () => {
    const { container } = render(
      <>
        <label htmlFor="message">Message</label>
        <Textarea data-autogrow id="message" />
        <Textarea aria-label="Disabled" disabled />
        <Textarea aria-label="Disabled but focusable" disabled focusable />
        <Textarea aria-label="Read-only" readOnly value="Fixed" />
        <Field>
          <FieldLabel>Bio</FieldLabel>
          <InputGroup>
            <Textarea invalid />
            <InputGroupAddon data-placement="bottom">
              <FieldDescription>12 over the limit</FieldDescription>
              <Button>Save</Button>
            </InputGroupAddon>
          </InputGroup>
          <FieldError>Use 60 characters or fewer.</FieldError>
        </Field>
      </>,
    );

    expect(await runAxe(container)).toEqual([]);
  });

  it('is a textbox named by the label of its Field', () => {
    render(
      <Field>
        <FieldLabel>Bio</FieldLabel>
        <Textarea required />
      </Field>,
    );

    const textarea = screen.getByRole('textbox', { name: 'Bio' }) as HTMLTextAreaElement;

    expect(textarea.required).toBe(true);
    expect(textarea.tabIndex).toBe(0);
  });

  it('is described by a FieldDescription in its InputGroup, and by what the consumer links', () => {
    render(
      <Field>
        <FieldLabel>Bio</FieldLabel>
        <InputGroup>
          <Textarea aria-describedby="limit" />
          <InputGroupAddon data-placement="bottom">
            <FieldDescription>18 left</FieldDescription>
          </InputGroupAddon>
        </InputGroup>
        <p id="limit">60 at most</p>
      </Field>,
    );

    const ids = screen.getByRole('textbox').getAttribute('aria-describedby');

    expect(textOf(ids)?.sort()).toEqual(['18 left', '60 at most']);
  });
});
