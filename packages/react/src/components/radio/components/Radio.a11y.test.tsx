import { render } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';

import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/field';

import { Radio } from './Radio';
import { RadioGroup } from './RadioGroup';

describe('Radio accessibility (WAI-ARIA APG Radio Group pattern)', () => {
  it('has no axe violations in its supported states', async () => {
    const { container } = render(
      <>
        <Field>
          <FieldLabel>Plan</FieldLabel>
          <RadioGroup defaultValue="free" invalid name="plan" required>
            <Radio value="free">Free</Radio>
            <Radio disabled value="pro">
              Pro
            </Radio>
            <Radio disabled focusable value="team">
              Team
            </Radio>
          </RadioGroup>
          <FieldDescription>You can change it later.</FieldDescription>
          <FieldError>Choose a plan.</FieldError>
        </Field>
        <RadioGroup aria-label="Size" disabled>
          <Radio aria-label="Small" value="s" />
          <Radio aria-label="Large" value="l" />
        </RadioGroup>
        <RadioGroup>
          <legend>Color</legend>
          <Radio value="red">Red</Radio>
        </RadioGroup>
      </>,
    );
    const { violations } = await axe.run(container, {
      // happy-dom does not compute layout or colors: those rules are covered in @jarl-ui/theme.
      rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
    });

    expect(violations.map((each) => `${each.id}: ${each.help}`)).toEqual([]);
  });
});
