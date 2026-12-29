import { act, fireEvent, render, screen } from '@testing-library/react';
import { createRef, type ReactNode, useState } from 'react';
import { createPortal } from 'react-dom';
import { describe, expect, it, vi } from 'vitest';

import { Dialog, DialogContent } from '@/components/dialog';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
} from '@/components/field';
import { Input } from '@/components/input';

import { Radio } from './Radio';
import { RadioGroup } from './RadioGroup';
import type { RadioGroupProps } from '../types/Radio.types';

type Plan = 'free' | 'pro';

const radio = (name: string) => screen.getByRole('radio', { name }) as HTMLInputElement;
const chosen = () =>
  (screen.getAllByRole('radio') as HTMLInputElement[])
    .filter(({ checked }) => checked)
    .map(({ value }) => value);

const Plans = (props: RadioGroupProps) => (
  <RadioGroup aria-label="Plan" {...props}>
    <Radio value="free">Free</Radio>
    <Radio value="pro">Pro</Radio>
  </RadioGroup>
);

const Controlled = () => {
  const [plan, setPlan] = useState<Plan | null>(null);

  return (
    <>
      <RadioGroup aria-label="Plan" onValueChange={setPlan} value={plan}>
        <Radio value="free">Free</Radio>
        <Radio value="pro">Pro</Radio>
      </RadioGroup>
      <button onClick={() => setPlan(null)} type="button">
        Clear
      </button>
      <output>{plan}</output>
    </>
  );
};

const describedBy = (element: Element) =>
  element
    .getAttribute('aria-describedby')
    ?.split(' ')
    .map((id) => document.getElementById(id)?.textContent);

describe('Radio', () => {
  it('renders a native radio input with the base class', () => {
    render(<Radio aria-label="Free" className="mine" value="free" />);

    expect(radio('Free').type).toBe('radio');
    expect(radio('Free').className).toBe('jarl-radio mine');
    expect(radio('Free').getAttribute('style')).toBeNull();
  });

  it('keeps type="radio" even if a type is passed', () => {
    // @ts-expect-error `type` is not part of the API
    render(<Radio aria-label="Free" type="checkbox" value="free" />);

    expect(radio('Free').type).toBe('radio');
  });

  it('wraps the input and the children in a label, and passes the rest to the input', () => {
    const ref = createRef<HTMLInputElement>();
    render(
      <Radio data-testid="input" ref={ref} value="free">
        Free
      </Radio>,
    );

    expect(ref.current).toBe(radio('Free'));
    expect(ref.current).toBe(screen.getByTestId('input'));
    expect(ref.current?.parentElement?.className).toBe('jarl-radio-label');
  });

  it('works with no group, as the native one', () => {
    const onCheckedChange = vi.fn();
    render(
      <>
        <Radio defaultChecked name="size" value="s">
          Small
        </Radio>
        <Radio name="size" onCheckedChange={onCheckedChange} value="l">
          Large
        </Radio>
      </>,
    );

    fireEvent.click(radio('Large'));

    expect(chosen()).toEqual(['l']);
    expect(onCheckedChange).toHaveBeenCalledExactlyOnceWith(true, expect.anything());
  });

  it('shows that it is invalid, but does not announce it: ARIA has it on the group', () => {
    render(<Radio aria-label="Free" invalid value="free" />);

    expect(radio('Free').getAttribute('data-invalid')).toBe('true');
    expect(radio('Free').hasAttribute('aria-invalid')).toBe(false);
  });

  it('calls no handler that chooses it while disabled', () => {
    const onClick = vi.fn();
    const onCheckedChange = vi.fn();
    render(
      <Radio
        disabled
        focusable
        name="plan"
        onCheckedChange={onCheckedChange}
        onClick={onClick}
        required
        value="free"
      >
        Free
      </Radio>,
    );

    fireEvent.click(radio('Free'));

    expect(chosen()).toEqual([]);
    expect(onClick).not.toHaveBeenCalled();
    expect(onCheckedChange).not.toHaveBeenCalled();
    expect(radio('Free').getAttribute('aria-disabled')).toBe('true');
    expect(radio('Free').disabled).toBe(false);
    expect(radio('Free').required).toBe(false);
  });
});

describe('RadioGroup', () => {
  it('renders a fieldset with the role and the base class', () => {
    render(<Plans className="mine" data-testid="group" />);
    const group = screen.getByRole('radiogroup', { name: 'Plan' });

    expect(group.tagName).toBe('FIELDSET');
    expect(group.className).toBe('jarl-radio-group mine');
    expect(group).toBe(screen.getByTestId('group'));
    expect(group.getAttribute('style')).toBeNull();
  });

  it('gives its name to the radios', () => {
    render(<Plans name="plan" />);

    expect(radio('Free').name).toBe('plan');
    expect(radio('Pro').name).toBe('plan');
  });

  it('generates a different name for each group without one', () => {
    render(
      <>
        <Plans />
        <Plans />
      </>,
    );
    const names = (screen.getAllByRole('radio') as HTMLInputElement[]).map(({ name }) => name);

    expect(names[0]).toBeTruthy();
    expect(names[0]).toBe(names[1]);
    expect(names[2]).not.toBe(names[0]);
  });

  it('starts with defaultValue and tells each choice, back and forth', () => {
    const onValueChange = vi.fn();
    render(<Plans defaultValue="free" onValueChange={onValueChange} />);

    expect(chosen()).toEqual(['free']);

    for (const name of ['Pro', 'Free', 'Pro']) {
      fireEvent.click(radio(name));
    }

    expect(chosen()).toEqual(['pro']);
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(['pro', 'free', 'pro']);
  });

  it('is controlled with value, and null is none', () => {
    render(<Controlled />);
    expect(chosen()).toEqual([]);

    fireEvent.click(radio('Pro'));
    expect(chosen()).toEqual(['pro']);
    expect(screen.getByRole('status').textContent).toBe('pro');

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(chosen()).toEqual([]);
  });

  it('keeps its value when nothing updates it', () => {
    const onValueChange = vi.fn();
    render(<Plans onValueChange={onValueChange} value="free" />);

    fireEvent.click(radio('Pro'));
    fireEvent.click(radio('Pro'));

    expect(chosen()).toEqual(['free']);
    expect(onValueChange).toHaveBeenCalledTimes(2);
  });

  it('calls the handlers of the radio before its own', () => {
    const calls: string[] = [];
    render(
      <RadioGroup aria-label="Plan" onValueChange={(value) => calls.push(`group ${value}`)}>
        <Radio
          onChange={() => calls.push('change')}
          onCheckedChange={() => calls.push('checked')}
          onClick={() => calls.push('click')}
          value="free"
        >
          Free
        </Radio>
      </RadioGroup>,
    );

    fireEvent.click(radio('Free'));

    expect(calls).toEqual(['click', 'change', 'checked', 'group free']);
  });

  it('is required and invalid on the group, and each radio requires and shows it', () => {
    render(<Plans invalid required />);
    const group = screen.getByRole('radiogroup');

    expect(group.getAttribute('aria-required')).toBe('true');
    expect(group.getAttribute('aria-invalid')).toBe('true');
    expect(group.getAttribute('data-invalid')).toBe('true');
    expect(radio('Free').required).toBe(true);
    expect(radio('Free').getAttribute('data-invalid')).toBe('true');
    expect(radio('Free').hasAttribute('aria-invalid')).toBe(false);
  });

  it('is apart from a group inside it, and from the ones in a dialog', () => {
    render(
      <RadioGroup aria-label="Plan" defaultValue="same" name="outer">
        <Radio value="same">Outer</Radio>
        <RadioGroup aria-label="Period" name="inner">
          <Radio value="same">Inner</Radio>
        </RadioGroup>
        <Dialog defaultOpen modal={false}>
          <DialogContent aria-label="Help">
            <Radio value="same">Loose</Radio>
          </DialogContent>
        </Dialog>
      </RadioGroup>,
    );

    expect(['Outer', 'Inner', 'Loose'].map((name) => radio(name).name)).toEqual([
      'outer',
      'inner',
      '',
    ]);
    expect(chosen()).toEqual(['same']);
    expect(radio('Outer').checked).toBe(true);
  });

  describe('in a Field', () => {
    it('takes its label, and the help and the error reach every radio', () => {
      render(
        <Field>
          <FieldLabel>Plan</FieldLabel>
          <Plans aria-label={undefined} />
          <FieldDescription>You can change it.</FieldDescription>
          <FieldError>Choose one.</FieldError>
        </Field>,
      );
      const group = screen.getByRole('radiogroup', { name: 'Plan' });

      for (const element of [group, radio('Free'), radio('Pro')]) {
        expect(describedBy(element)).toEqual(['You can change it.', 'Choose one.']);
      }

      expect(radio('Free').id).toBe('');
      expect(radio('Free').hasAttribute('data-field-control')).toBe(false);
    });

    it('lets an option have a Field of its own', () => {
      render(
        <Field>
          <FieldLabel>Plan</FieldLabel>
          <RadioGroup name="plan">
            <Field>
              <Radio value="pro">Pro</Radio>
              <FieldDescription>Ten projects.</FieldDescription>
            </Field>
            <Radio value="other">Other</Radio>
            <Field>
              <FieldLabel>Which one</FieldLabel>
              <Input />
            </Field>
          </RadioGroup>
          <FieldError>Choose one.</FieldError>
        </Field>,
      );

      expect(describedBy(radio('Pro'))).toEqual(['Ten projects.', 'Choose one.']);
      expect(radio('Pro').name).toBe('plan');
      expect(screen.getByRole('textbox', { name: 'Which one' })).toBeTruthy();
      expect(screen.getByRole('textbox').hasAttribute('aria-describedby')).toBe(false);
    });
  });

  it('types the value with the one of the state', () => {
    const setPlan = (_: Plan) => {};

    render(
      <>
        <RadioGroup aria-label="A" onValueChange={setPlan} value={'free' as Plan} />
        <RadioGroup<Plan> aria-label="B" defaultValue="free" onValueChange={setPlan} />
        {/* @ts-expect-error without `value`, the type has to be written */}
        <RadioGroup aria-label="D" defaultValue="free" onValueChange={setPlan} />
        {/* @ts-expect-error a value that the state does not have */}
        <RadioGroup<Plan> aria-label="C" defaultValue="team" />
      </>,
    );

    expect(screen.getAllByRole('radiogroup')).toHaveLength(4);
  });

  describe('a group with no name', () => {
    const renderAndWarn = async (element: ReactNode) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      render(element);
      // The warning waits for the parts that mount in the same render.
      await act(() => new Promise((resolve) => setTimeout(resolve, 5)));
      const messages = warn.mock.calls.map(([message]) => message);
      warn.mockRestore();

      return messages;
    };

    it('is not told out of the document, where its label cannot be looked up', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      render(
        <Field>
          <FieldLabel>Plan</FieldLabel>
          <RadioGroup />
        </Field>,
        { container: document.createElement('div') },
      );
      // An error in the timer fails the run.
      await act(() => new Promise((resolve) => setTimeout(resolve, 5)));
      expect(warn).not.toHaveBeenCalled();
      warn.mockRestore();
    });

    it('is not told in a shadow root, where its label is', async () => {
      const root = document.body
        .appendChild(document.createElement('div'))
        .attachShadow({ mode: 'open' });

      expect(
        await renderAndWarn(
          createPortal(
            <Field>
              <FieldLabel>Plan</FieldLabel>
              <RadioGroup />
            </Field>,
            root,
          ),
        ),
      ).toEqual([]);
      root.host.remove();
    });

    it.each<[string, ReactNode]>([
      ['alone', <RadioGroup key="g" />],
      [
        'in a Field with no label',
        <Field key="f">
          <RadioGroup />
        </Field>,
      ],
      [
        'in a FieldGroup, whose legend names only that one',
        <FieldGroup key="g">
          <FieldLegend>Trip</FieldLegend>
          <RadioGroup />
        </FieldGroup>,
      ],
    ])('is told %s', async (_, element) => {
      expect(await renderAndWarn(element)).toEqual([
        expect.stringMatching(/a RadioGroup has no name.*FieldLabel/),
      ]);
    });

    it.each<[string, ReactNode]>([
      [
        'the label of its Field',
        <Field key="f">
          <FieldLabel>Plan</FieldLabel>
          <RadioGroup />
        </Field>,
      ],
      [
        'a legend',
        <RadioGroup key="g">
          <legend>Plan</legend>
        </RadioGroup>,
      ],
      ['an aria-label', <RadioGroup aria-label="Plan" key="g" />],
    ])('is not told when it has %s', async (_, element) => {
      expect(await renderAndWarn(element)).toEqual([]);
    });
  });
});
