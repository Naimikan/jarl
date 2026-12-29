import { act, fireEvent, render, screen } from '@testing-library/react';
import { createRef, type ReactNode, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Checkbox, useCheckbox } from '@/components/checkbox';
import { Dialog, DialogContent } from '@/components/dialog';
import { Input, InputGroup, InputGroupAddon, useInput } from '@/components/input';
import { InputNumber, InputNumberIncrement } from '@/components/input-number';
import { Radio, RadioGroup } from '@/components/radio';
import { Switch } from '@/components/switch';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/tooltip';
import { finishClosing, stubPopoverApi } from '@/utilities/floating/hooks/popover.test-utils';

import { useField } from '../hooks/useField';
import { Field } from './Field';
import { FieldDescription } from './FieldDescription';
import { FieldError } from './FieldError';
import { FieldGroup } from './FieldGroup';
import { FieldLabel } from './FieldLabel';
import { FieldLegend } from './FieldLegend';

stubPopoverApi();

const warn = vi.fn();

beforeEach(() => {
  warn.mockReset();
  vi.spyOn(console, 'warn').mockImplementation(warn);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

/** The warnings wait for the parts that mount in the same render. */
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 5)));

/** The text of what describes an element, in order. A part that is not there is reported. */
const describedBy = (element: Element) =>
  (element.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent ?? `missing ${id}`);

const Example = ({ children, error }: { children: ReactNode; error?: string }) => (
  <Field>
    <FieldLabel>Email</FieldLabel>
    {children}
    <FieldDescription>For the invoice.</FieldDescription>
    <FieldError>{error}</FieldError>
  </Field>
);

const CONTROLS: [name: string, role: string, control: ReactNode][] = [
  ['Input', 'textbox', <Input key="i" />],
  ['InputNumber', 'spinbutton', <InputNumber key="n" />],
  ['Checkbox', 'checkbox', <Checkbox key="c" />],
  ['Switch', 'switch', <Switch key="s" />],
];

const Swap = () => {
  const [long, setLong] = useState(false);

  return (
    <Example>
      {long ? <Input id="long" key="long" /> : <InputNumber key="short" />}
      <button onClick={() => setLong(true)} type="button">
        Swap
      </button>
    </Example>
  );
};

const TextArea = () => <textarea {...useInput<HTMLTextAreaElement>({})} />;

const Picker = (props: { 'aria-label'?: string; id?: string }) => (
  // biome-ignore lint/a11y/useFocusableInteractive: only its name matters here
  // biome-ignore lint/a11y/useAriaPropsForRole: only its name matters here
  <div role="slider" {...useField(props)} />
);

const Box = () => (
  <div {...useCheckbox<HTMLDivElement, object>(useField({ nativeInput: false }))} />
);

describe('Field', () => {
  describe.each(CONTROLS)('with %s', (_, role, control) => {
    it('names and describes it, with no ids written', () => {
      render(<Example error="Not valid.">{control}</Example>);
      const element = screen.getByRole(role, { name: 'Email' });

      expect((screen.getByText('Email') as HTMLLabelElement).control).toBe(element);
      expect(describedBy(element)).toEqual(['For the invoice.', 'Not valid.']);
      expect(element.getAttribute('data-field-control')).toBe('true');
    });

    it('leaves it as it is outside a Field', () => {
      render(control);
      const element = screen.getByRole(role);

      expect(element.hasAttribute('aria-describedby')).toBe(false);
      expect(element.hasAttribute('data-field-control')).toBe(false);
    });
  });

  it('is a div that takes every prop, className and ref', () => {
    const ref = createRef<HTMLDivElement>();
    render(<Field className="mine" data-testid="field" id="own" ref={ref} />);

    expect(screen.getByTestId('field')).toBe(ref.current);
    expect(ref.current?.className).toBe('jarl-field mine');
    expect(ref.current?.getAttribute('id')).toBe('own');
  });

  it('passes className, ref and the other props to its parts', () => {
    const refs = [
      createRef<HTMLLabelElement>(),
      createRef<HTMLElement>(),
      createRef<HTMLElement>(),
    ] as const;
    render(
      <Field>
        <FieldLabel className="mine" ref={refs[0]} title="t" />
        <FieldDescription className="mine" ref={refs[1]} title="t" />
        <FieldError className="mine" ref={refs[2]} title="t" />
      </Field>,
    );

    expect(refs.map(({ current }) => current?.localName)).toEqual(['label', 'p', 'div']);

    for (const { current } of refs) {
      expect(current?.className).toMatch(/^jarl-field-[a-z]+ mine$/);
      expect(current?.title).toBe('t');
    }
  });

  it('describes the control only with the parts that are there', () => {
    const { rerender } = render(
      <Field>
        <Input aria-label="Name" />
      </Field>,
    );
    expect(screen.getByRole('textbox').hasAttribute('aria-describedby')).toBe(false);

    rerender(
      <Field>
        <Input aria-label="Name" />
        <FieldDescription>Help</FieldDescription>
      </Field>,
    );
    expect(describedBy(screen.getByRole('textbox'))).toEqual(['Help']);

    rerender(
      <Field>
        <Input aria-label="Name" />
      </Field>,
    );
    expect(screen.getByRole('textbox').hasAttribute('aria-describedby')).toBe(false);
  });

  it('follows your ids, and adds your description to its own', () => {
    render(
      <>
        <p id="mine">Mine</p>
        <Field>
          <FieldLabel id="label">Email</FieldLabel>
          <Input aria-describedby="mine" id="email" />
          <FieldDescription id="help">Help</FieldDescription>
          <FieldError id="error">Error</FieldError>
        </Field>
      </>,
    );
    const input = screen.getByRole('textbox', { name: 'Email' });

    expect(input.id).toBe('email');
    expect(input.getAttribute('aria-describedby')).toBe('mine help error');
  });

  it('keeps the help and the error when your description is empty', () => {
    render(
      <Example error="Not valid.">
        <Input {...{ 'aria-describedby': '' }} />
      </Example>,
    );

    expect(describedBy(screen.getByRole('textbox'))).toEqual(['For the invoice.', 'Not valid.']);
  });

  it('says nothing about the state of the control', () => {
    render(
      <Example error="Not valid.">
        <Input />
      </Example>,
    );

    expect(screen.getByRole('textbox').hasAttribute('aria-invalid')).toBe(false);
    expect(screen.getByRole('textbox').hasAttribute('data-invalid')).toBe(false);
  });

  it('connects the control that takes the place of another', () => {
    render(<Swap />);
    fireEvent.click(screen.getByText('Swap'));

    expect(screen.getByLabelText('Email').getAttribute('id')).toBe('long');
    expect(describedBy(screen.getByLabelText('Email'))).toEqual(['For the invoice.', '']);
  });

  it('leaves the name of a checkbox to its own text', () => {
    render(
      <Field>
        <Checkbox>I accept</Checkbox>
        <FieldError>Accept it to go on.</FieldError>
      </Field>,
    );

    expect(describedBy(screen.getByRole('checkbox', { name: 'I accept' }))).toEqual([
      'Accept it to go on.',
    ]);
  });

  it('keeps the stepper buttons linked to the number', () => {
    render(
      <Example>
        <InputGroup>
          <InputNumber />
          <InputGroupAddon>
            <InputNumberIncrement />
          </InputGroupAddon>
        </InputGroup>
      </Example>,
    );

    expect(screen.getByRole('button').getAttribute('aria-controls')).toBe(
      screen.getByLabelText('Email').id,
    );
  });

  it('connects a field of yours made with useInput', () => {
    render(
      <Example>
        <TextArea />
      </Example>,
    );

    expect(screen.getByLabelText('Email').localName).toBe('textarea');
  });

  describe('useField', () => {
    it('connects a control of yours, also one a label cannot name', () => {
      render(
        <Example error="Not valid.">
          <Picker />
        </Example>,
      );
      const slider = screen.getByRole('slider', { name: 'Email' });

      expect(describedBy(slider)).toEqual(['For the invoice.', 'Not valid.']);
    });

    it('keeps the name you give it', () => {
      render(
        <Example>
          <Picker aria-label="Color" />
        </Example>,
      );

      expect(screen.getByRole('slider', { name: 'Color' }).hasAttribute('aria-labelledby')).toBe(
        false,
      );
    });

    it('returns your props outside a Field', () => {
      render(<Picker id="own" />);

      expect(screen.getByRole('slider').outerHTML).toBe('<div role="slider" id="own"></div>');
    });

    it('names a non-native checkbox, and is not connected twice', async () => {
      render(
        <Example>
          <Box />
        </Example>,
      );
      await settle();

      expect(describedBy(screen.getByRole('checkbox', { name: 'Email' }))).toEqual([
        'For the invoice.',
        '',
      ]);
      expect(warn).not.toHaveBeenCalled();
    });
  });

  describe('what it does not reach', () => {
    it('a field in a dialog inside it', async () => {
      render(
        <Field>
          <FieldLabel>Outer</FieldLabel>
          <Input />
          <Dialog defaultOpen modal={false}>
            <DialogContent aria-label="Dialog">
              <Input aria-label="Loose" />
              <Field>
                <FieldLabel>Inner</FieldLabel>
                <Input />
              </Field>
            </DialogContent>
          </Dialog>
        </Field>,
      );
      await finishClosing();
      const outer = screen.getByRole('textbox', { name: 'Outer' });

      expect(screen.getByRole('textbox', { name: 'Loose' }).hasAttribute('id')).toBe(false);
      expect(screen.getByRole('textbox', { name: 'Inner' }).id).not.toBe(outer.id);
    });

    it('a control in an addon, or in a tooltip', async () => {
      render(
        <Field>
          <FieldLabel>Price</FieldLabel>
          <InputGroup>
            <Input />
            <InputGroupAddon>
              <Checkbox aria-label="Taxes" />
            </InputGroupAddon>
          </InputGroup>
          <Tooltip defaultOpen>
            <TooltipTrigger>?</TooltipTrigger>
            <TooltipContent>
              <Input aria-label="In a tooltip" />
            </TooltipContent>
          </Tooltip>
        </Field>,
      );
      await finishClosing();

      expect(screen.getByRole('checkbox', { name: 'Taxes' }).hasAttribute('id')).toBe(false);
      expect(screen.getByLabelText('In a tooltip').hasAttribute('id')).toBe(false);
      await settle();
      // Only the one of the tooltip, about the input in it.
      expect(warn).not.toHaveBeenCalledWith(expect.stringMatching(/a Field/));
    });
  });

  describe('FieldError', () => {
    it('is in the page before its text, so a screen reader announces it', () => {
      const { rerender } = render(
        <Example>
          <Input />
        </Example>,
      );
      const region = document.querySelector('.jarl-field-error');

      expect(region?.childNodes.length).toBe(0);
      expect(region?.getAttribute('aria-live')).toBe('polite');

      rerender(
        <Example error="Not valid.">
          <Input />
        </Example>,
      );
      expect(document.querySelector('.jarl-field-error')).toBe(region);
      expect(region?.textContent).toBe('Not valid.');
    });

    it.each([
      [{ role: 'alert' }, null],
      [{ 'aria-live': 'off' as const }, 'off'],
    ])('announces it as you say: %o', (props, live) => {
      render(
        <Field>
          <Input aria-label="Name" />
          <FieldError {...props} />
        </Field>,
      );

      expect(document.querySelector('.jarl-field-error')?.getAttribute('aria-live')).toBe(live);
    });

    it('takes any content, or an element of yours', () => {
      render(
        <Field>
          <Input aria-label="Name" />
          <FieldDescription render={<div className="help">Help</div>} />
          <FieldError render={(props) => <ul {...props} />}>
            <li>Too short.</li>
            <li>
              Taken. <a href="/login">Log in</a>
            </li>
          </FieldError>
        </Field>,
      );

      expect(screen.getByRole('list').className).toBe('jarl-field-error');
      expect(screen.getByText('Help').className).toBe('jarl-field-description help');
      expect(describedBy(screen.getByRole('textbox'))).toEqual(['Help', 'Too short.Taken. Log in']);
    });
  });

  describe('FieldGroup', () => {
    it('is a fieldset with its legend, described by its help and its error', () => {
      const ref = createRef<HTMLFieldSetElement>();
      const { rerender } = render(
        <FieldGroup className="mine" ref={ref}>
          <FieldLegend className="yours">Topics</FieldLegend>
          <FieldDescription>One or more.</FieldDescription>
          <FieldError>Choose one.</FieldError>
        </FieldGroup>,
      );
      const group = screen.getByRole('group', { name: 'Topics' });

      expect(group).toBe(ref.current);
      expect(group.className).toBe('jarl-field-group mine');
      expect(screen.getByText('Topics').className).toBe('jarl-field-legend yours');
      expect(describedBy(group)).toEqual(['One or more.', 'Choose one.']);

      rerender(<FieldGroup ref={ref} />);
      expect(ref.current?.hasAttribute('aria-describedby')).toBe(false);
    });

    it('leaves its controls to their own label and their own Field', () => {
      render(
        <FieldGroup>
          <FieldLegend>Topics</FieldLegend>
          <Checkbox>Events</Checkbox>
          <Checkbox>Offers</Checkbox>
          <Field>
            <FieldLabel>Other</FieldLabel>
            <Input />
            <FieldError>Write it.</FieldError>
          </Field>
          <FieldError>Choose one.</FieldError>
        </FieldGroup>,
      );

      expect(describedBy(screen.getByRole('checkbox', { name: 'Events' }))).toEqual([]);
      expect(describedBy(screen.getByRole('textbox', { name: 'Other' }))).toEqual(['Write it.']);
      expect(describedBy(screen.getByRole('group'))).toEqual(['Choose one.']);
      expect(document.querySelectorAll('[aria-invalid], [data-invalid]')).toHaveLength(0);
    });

    it('can be in an option of a RadioGroup, which is apart from its Field', async () => {
      render(
        <Field>
          <FieldLabel>Delivery</FieldLabel>
          <RadioGroup>
            <Radio value="home">At home</Radio>
            <FieldGroup>
              <FieldLegend>Address</FieldLegend>
              <Checkbox>Ring the bell</Checkbox>
            </FieldGroup>
          </RadioGroup>
        </Field>,
      );
      await settle();

      expect(warn).not.toHaveBeenCalled();
    });

    it('lets a control point to the error of the group too', () => {
      render(
        <FieldGroup>
          <FieldLegend>Topics</FieldLegend>
          <Checkbox aria-describedby="topics-error">Events</Checkbox>
          <FieldError id="topics-error">Choose one.</FieldError>
        </FieldGroup>,
      );

      expect(describedBy(screen.getByRole('checkbox'))).toEqual(['Choose one.']);
      expect(describedBy(screen.getByRole('group'))).toEqual(['Choose one.']);
    });

    it('is apart from a group around it, and from a dialog inside it', () => {
      render(
        <FieldGroup>
          <FieldLegend>Trip</FieldLegend>
          <FieldGroup>
            <FieldLegend>Dates</FieldLegend>
            <FieldError>Inner.</FieldError>
          </FieldGroup>
          <Dialog defaultOpen modal={false}>
            <DialogContent aria-label="Help">
              <Field>
                <FieldLabel>City</FieldLabel>
                <Input />
              </Field>
            </DialogContent>
          </Dialog>
          <FieldError>Outer.</FieldError>
        </FieldGroup>,
      );

      expect(describedBy(screen.getByRole('group', { name: 'Trip' }))).toEqual(['Outer.']);
      expect(describedBy(screen.getByRole('group', { name: 'Dates' }))).toEqual(['Inner.']);
      expect(describedBy(screen.getByRole('textbox', { name: 'City' }))).toEqual([]);
    });
  });

  describe('an id written by hand and added by Jarl', () => {
    it.each<[string, string, ReactNode]>([
      [
        'a control',
        'textbox',
        <Field key="f">
          <Input aria-describedby="help more" />
          <FieldDescription id="help">Help.</FieldDescription>
        </Field>,
      ],
      [
        'a FieldGroup',
        'group',
        <FieldGroup aria-describedby="help more" aria-label="Topics" key="g">
          <FieldDescription id="help">Help.</FieldDescription>
        </FieldGroup>,
      ],
      [
        'a Radio, with the help of its group',
        'radio',
        <Field key="f">
          <RadioGroup aria-label="Plan">
            <Radio aria-describedby="help more" value="free" />
          </RadioGroup>
          <FieldDescription id="help">Help.</FieldDescription>
        </Field>,
      ],
      [
        'the trigger of a Tooltip',
        'button',
        <Tooltip id="help" key="t">
          <TooltipTrigger aria-describedby="help more">Archive</TooltipTrigger>
          <TooltipContent>Help.</TooltipContent>
        </Tooltip>,
      ],
      [
        'the element in render',
        'button',
        <Tooltip id="help" key="t">
          <TooltipTrigger
            render={
              <button aria-describedby="help more" type="button">
                Archive
              </button>
            }
          />
          <TooltipContent>Help.</TooltipContent>
        </Tooltip>,
      ],
    ])('is there once on %s', (_, role, element) => {
      render(element);

      expect(screen.getByRole(role).getAttribute('aria-describedby')).toBe('help more');
    });
  });

  describe('its warnings', () => {
    it('says nothing when all is right', async () => {
      render(
        <Example>
          <Input />
        </Example>,
      );
      await settle();

      expect(warn).not.toHaveBeenCalled();
    });

    it.each<[string, ReactNode, RegExp]>([
      [
        'a native input, which is not connected',
        <Example key="e">
          <input />
        </Example>,
        /is not connected.*useField/,
      ],
      [
        'two controls',
        <Example key="e">
          <Input />
          <InputNumber />
        </Example>,
        /two controls/,
      ],
      [
        'a checkbox with two labels',
        <Example key="e">
          <Checkbox>I accept</Checkbox>
        </Example>,
        /two labels/,
      ],
      [
        'two errors',
        <Field key="e">
          <Input aria-label="Name" />
          <FieldError />
          <FieldError />
        </Field>,
        /two parts of the same kind \(error\)/,
      ],
      [
        'a group in a Field, which does not name it',
        <Field key="f">
          <FieldLabel>Topics</FieldLabel>
          <FieldGroup>
            <Checkbox>Events</Checkbox>
          </FieldGroup>
        </Field>,
        /Take it out of the Field.*FieldLegend/,
      ],
      [
        'a native input in a Field of a group',
        <FieldGroup aria-label="Contact" key="g">
          <Example>
            <input />
          </Example>
        </FieldGroup>,
        /is not connected.*useField/,
      ],
      [
        'the help of two controls written in their group',
        <FieldGroup key="g">
          <FieldLegend>Topics</FieldLegend>
          <Checkbox>Events</Checkbox>
          <FieldDescription>Once a month.</FieldDescription>
          <Checkbox>Offers</Checkbox>
          <FieldDescription>Once a week.</FieldDescription>
        </FieldGroup>,
        /a FieldGroup has two parts.*\(description\).*in a Field/,
      ],
      [
        'a group with no name',
        <FieldGroup key="g">
          <Checkbox>Events</Checkbox>
        </FieldGroup>,
        /a FieldGroup has no name.*FieldLegend/,
      ],
      [
        'a legend that the browser does not take as the name of its group',
        <FieldGroup key="g">
          <div>
            <FieldLegend>Topics</FieldLegend>
          </div>
        </FieldGroup>,
        /a FieldGroup has no name.*directly/,
      ],
      [
        'an empty legend',
        <FieldGroup key="g">
          <FieldLegend />
        </FieldGroup>,
        /a FieldGroup has no name/,
      ],
      [
        'an aria-labelledby with no element',
        <FieldGroup aria-labelledby="missing" key="g" />,
        /a FieldGroup has no name/,
      ],
      ['a blank aria-label', <FieldGroup aria-label=" " key="g" />, /a FieldGroup has no name/],
    ])('tells about %s', async (_, element, message) => {
      render(element);
      await settle();

      expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(message));
    });

    it.each<[string, ReactNode]>([
      [
        'a FieldLegend',
        <FieldGroup key="g">
          <FieldLegend>Topics</FieldLegend>
        </FieldGroup>,
      ],
      ['an aria-label', <FieldGroup aria-label="Topics" key="g" />],
      [
        'an aria-labelledby',
        <div key="g">
          <h2 id="topics">Topics</h2>
          <FieldGroup aria-labelledby="missing topics" />
        </div>,
      ],
      ['a title', <FieldGroup key="g" title="Topics" />],
      ['no name, which is not a group', <FieldGroup key="g" role="presentation" />],
    ])('says nothing about a group with %s', async (_, element) => {
      render(element);
      await settle();

      expect(warn).not.toHaveBeenCalled();
    });

    it('says nothing in production', async () => {
      vi.stubEnv('NODE_ENV', 'production');
      render(<FieldGroup />);
      await settle();

      expect(warn).not.toHaveBeenCalled();
    });

    it('tells about a FieldError that mounts with its text', async () => {
      const { rerender } = render(
        <Field>
          <Input aria-label="Name" />
        </Field>,
      );
      rerender(
        <Field>
          <Input aria-label="Name" />
          <FieldError>Not valid.</FieldError>
        </Field>,
      );
      await settle();

      expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(/FieldError.*always/));
    });

    it.each([{ role: 'alert' }, { 'aria-live': 'off' as const }])(
      'says nothing about a FieldError that mounts with its text and %o',
      async (props) => {
        const { rerender } = render(<Field />);
        rerender(
          <Field>
            <FieldError {...props}>Not valid.</FieldError>
          </Field>,
        );
        await settle();

        expect(warn).not.toHaveBeenCalled();
      },
    );

    it('says nothing about a control that is apart, in a dialog or an addon', async () => {
      render(
        <Field>
          <FieldLabel>Filters</FieldLabel>
          <InputGroupAddon>
            <Input aria-label="Loose" />
          </InputGroupAddon>
          <Dialog defaultOpen modal={false}>
            <DialogContent aria-label="Filters">
              <Input aria-label="City" />
            </DialogContent>
          </Dialog>
        </Field>,
      );
      await settle();

      expect(warn).not.toHaveBeenCalled();
    });

    it('tells about a native input in a Field that is in a dialog', async () => {
      render(
        <Dialog defaultOpen modal={false}>
          <DialogContent aria-label="Filters">
            <Example>
              <input />
            </Example>
          </DialogContent>
        </Dialog>,
      );
      await settle();

      expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(/is not connected/));
    });

    it('tells where a part has to go', () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});

      expect(() => render(<FieldError />)).toThrow('Jarl: FieldError must be used inside a Field');
      expect(() =>
        render(
          <FieldGroup>
            <FieldLabel>Topics</FieldLabel>
          </FieldGroup>,
        ),
      ).toThrow(/name the FieldGroup with a FieldLegend/);

      for (const wrong of [
        <FieldLegend key="l" />,
        <Field key="f">
          <FieldLegend />
        </Field>,
      ]) {
        expect(() => render(wrong)).toThrow(/FieldLegend must be used inside a FieldGroup/);
      }
    });
  });
});
