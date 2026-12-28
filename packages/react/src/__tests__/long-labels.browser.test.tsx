import { render } from '@testing-library/react';
import { describe, expect, inject, it } from 'vitest';
import type { ReactNode } from 'react';

import { Checkbox } from '@/components/checkbox';
import { Field, FieldGroup, FieldLabel, FieldLegend } from '@/components/field';
import { Input } from '@/components/input';
import { Radio, RadioGroup } from '@/components/radio';
import { Switch } from '@/components/switch';

const WORD = 'Donaudampfschifffahrtsgesellschaftskapitän';

const LABELS: Record<string, ReactNode> = {
  Checkbox: <Checkbox>{WORD}</Checkbox>,
  Radio: <Radio value="a">{WORD}</Radio>,
  'Radio in a RadioGroup': (
    <RadioGroup aria-label="Job">
      <Radio value="a">{WORD}</Radio>
    </RadioGroup>
  ),
  'Radio in a Field in a RadioGroup': (
    <RadioGroup aria-label="Job">
      <Field>
        <Radio value="a">{WORD}</Radio>
      </Field>
    </RadioGroup>
  ),
  'the legend of a FieldGroup': (
    <FieldGroup>
      <FieldLegend>{WORD}</FieldLegend>
    </FieldGroup>
  ),
  'a Checkbox in a FieldGroup': (
    <FieldGroup>
      <Checkbox>{WORD}</Checkbox>
    </FieldGroup>
  ),
  'the legend of a RadioGroup': (
    <RadioGroup>
      <legend>{WORD}</legend>
    </RadioGroup>
  ),
  'a Field with an Input in a RadioGroup': (
    <RadioGroup aria-label="Job">
      <Field>
        <FieldLabel>{WORD}</FieldLabel>
        <Input />
      </Field>
    </RadioGroup>
  ),
  Switch: <Switch>{WORD}</Switch>,
};

describe('A word longer than the room of its label', () => {
  it.each(Object.entries(LABELS))('wraps in %s', (_, label) => {
    const { getByTestId } = render(
      <>
        <style>{Object.values(inject('themeStyles')).join('')}</style>
        <div data-testid="room" style={{ inlineSize: 160 }}>
          {label}
        </div>
      </>,
    );

    // The text itself: in Chromium, a fieldset does not count what its legend lets out.
    const room = getByTestId('room');
    const text = document.createRange();
    text.selectNodeContents(room);
    const widest = Math.max(...[...text.getClientRects()].map(({ right }) => right));

    expect(widest).toBeLessThanOrEqual(room.getBoundingClientRect().right + 1);
  });
});
