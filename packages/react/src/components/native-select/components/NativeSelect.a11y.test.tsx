import { render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';

import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/field';
import { InputGroup, InputGroupAddon } from '@/components/input';

import { NativeSelect } from './NativeSelect';

const runAxe = async (container: HTMLElement) => {
  const { violations } = await axe.run(container, {
    // happy-dom does not compute layout or colors: those rules are covered in @jarl-ui/theme.
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });

  return violations.map((each) => `${each.id}: ${each.help}`);
};

const options = (
  <>
    <option value="">Choose a country</option>
    <optgroup label="Europe">
      <option value="es">Spain</option>
      <option disabled value="fr">
        France
      </option>
    </optgroup>
  </>
);

describe('NativeSelect accessibility', () => {
  it('has no axe violations in its supported states', async () => {
    const { container } = render(
      <>
        <label htmlFor="country">Country</label>
        <NativeSelect id="country">{options}</NativeSelect>
        <NativeSelect aria-label="Disabled" disabled>
          {options}
        </NativeSelect>
        <NativeSelect aria-label="Disabled but focusable" disabled focusable>
          {options}
        </NativeSelect>
        <NativeSelect aria-label="Several" multiple size={3}>
          {options}
        </NativeSelect>
        <NativeSelect aria-label="Several, disabled but focusable" disabled focusable multiple>
          {options}
        </NativeSelect>
        <Field>
          <FieldLabel>Residence</FieldLabel>
          <InputGroup>
            <InputGroupAddon aria-hidden>→</InputGroupAddon>
            <NativeSelect invalid required>
              {options}
            </NativeSelect>
          </InputGroup>
          <FieldDescription>Where you pay taxes.</FieldDescription>
          <FieldError>Choose a country.</FieldError>
        </Field>
      </>,
    );

    expect(await runAxe(container)).toEqual([]);
  });

  it('has the roles of the browser', () => {
    render(
      <>
        <NativeSelect aria-label="One" />
        <NativeSelect aria-label="Rows" size={4} />
        <NativeSelect aria-label="Several" multiple />
      </>,
    );

    expect(screen.getByRole('combobox', { name: 'One' }).hasAttribute('role')).toBe(false);
    expect(screen.getByRole('listbox', { name: 'Rows' }).hasAttribute('role')).toBe(false);
    expect(screen.getByRole('listbox', { name: 'Several' }).hasAttribute('role')).toBe(false);
  });

  it('is named and described by its Field', () => {
    render(
      <Field>
        <FieldLabel>Country</FieldLabel>
        <NativeSelect />
        <FieldDescription>Where you pay taxes.</FieldDescription>
      </Field>,
    );

    const id = screen.getByRole('combobox', { name: 'Country' }).getAttribute('aria-describedby');

    expect(document.getElementById(id ?? '')?.textContent).toBe('Where you pay taxes.');
  });
});
