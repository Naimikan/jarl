import { render } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';

import { Checkbox } from '@/components/checkbox';
import { Input, InputGroup, InputGroupAddon } from '@/components/input';
import { InputNumber, InputNumberDecrement, InputNumberIncrement } from '@/components/input-number';
import { Switch } from '@/components/switch';

import { useField } from '../hooks/useField';
import { Field } from './Field';
import { FieldDescription } from './FieldDescription';
import { FieldError } from './FieldError';
import { FieldGroup } from './FieldGroup';
import { FieldLabel } from './FieldLabel';
import { FieldLegend } from './FieldLegend';

const Country = () => (
  <select {...useField({ name: 'country' })}>
    <option>Norway</option>
  </select>
);

const Volume = () => (
  <div
    aria-valuemax={10}
    aria-valuemin={0}
    aria-valuenow={5}
    role="slider"
    tabIndex={0}
    {...useField({})}
  />
);

describe('Field accessibility', () => {
  it('has no axe violations around each control', async () => {
    const { container } = render(
      <>
        <Field>
          <FieldLabel>Email</FieldLabel>
          <Input invalid required type="email" />
          <FieldDescription>For the invoice.</FieldDescription>
          <FieldError>Write an email, such as ada@example.com.</FieldError>
        </Field>
        <Field>
          <FieldLabel>Seats</FieldLabel>
          <InputGroup>
            <InputNumber disabled />
            <InputGroupAddon>
              <InputNumberDecrement />
              <InputNumberIncrement />
            </InputGroupAddon>
          </InputGroup>
          <FieldError />
        </Field>
        <Field>
          <Checkbox invalid>I accept</Checkbox>
          <FieldError>Accept to go on.</FieldError>
        </Field>
        <FieldGroup>
          <FieldLegend>Topics</FieldLegend>
          <Checkbox name="topics">Events</Checkbox>
          <Field>
            <FieldLabel>Other</FieldLabel>
            <Input />
          </Field>
          <FieldDescription>At least one.</FieldDescription>
          <FieldError>Choose a topic.</FieldError>
        </FieldGroup>
        <Field>
          <FieldLabel>Alerts</FieldLabel>
          <Switch />
        </Field>
        <Field>
          <FieldLabel>Country</FieldLabel>
          <Country />
          <FieldError
            render={(props) => (
              <div {...props}>
                <ul>
                  <li>Choose one.</li>
                </ul>
              </div>
            )}
          />
        </Field>
        <Field>
          <FieldLabel>Volume</FieldLabel>
          <Volume />
        </Field>
      </>,
    );

    const { violations } = await axe.run(container, {
      // happy-dom does not compute layout or colors: those rules are covered in @jarl-ui/theme.
      rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
    });

    expect(violations.map((each) => `${each.id}: ${each.help}`)).toEqual([]);
  });
});
