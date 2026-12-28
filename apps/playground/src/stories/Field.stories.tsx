import { type CSSProperties, type FormEvent, useState } from 'react';
import { expect, userEvent } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from '@jarl-ui/react/button';
import { Checkbox } from '@jarl-ui/react/checkbox';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@jarl-ui/react/dialog';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  type UseFieldProps,
  useField,
} from '@jarl-ui/react/field';
import { Input, InputGroup, InputGroupAddon } from '@jarl-ui/react/input';
import {
  InputNumber,
  InputNumberDecrement,
  InputNumberIncrement,
} from '@jarl-ui/react/input-number';
import { Switch, SwitchControl, SwitchThumb } from '@jarl-ui/react/switch';

import { expectVisible, getPage } from './play';

interface ExampleProps {
  disabled?: boolean;
  error?: string;
  focusable?: boolean;
  help?: string;
  label: string;
  readOnly?: boolean;
  required?: boolean;
}

const Example = ({ error = '', help, label, ...control }: ExampleProps) => (
  <Field>
    <FieldLabel>{label}</FieldLabel>
    <Input invalid={error !== ''} {...control} />
    {help ? <FieldDescription>{help}</FieldDescription> : null}
    <FieldError>{error}</FieldError>
  </Field>
);

const meta = {
  title: 'Components/Forms/Field',
  component: Example,
  parameters: { layout: 'centered' },
  args: {
    disabled: false,
    error: '',
    focusable: undefined,
    help: 'We send the invoices here.',
    label: 'Work email',
    readOnly: false,
    required: false,
  },
  decorators: [
    (Story) => (
      <div style={{ display: 'grid', gap: 20, inlineSize: 'min(20rem, 80vw)' }}>{Story()}</div>
    ),
  ],
} satisfies Meta<typeof Example>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Required: Story = { args: { required: true } };

export const WithError: Story = {
  args: { error: 'Write the part after the @, such as example.com.', required: true },
};

export const Disabled: Story = { args: { disabled: true } };

export const DisabledFocusable: Story = { args: { disabled: true, focusable: true } };

export const ReadOnly: Story = { args: { readOnly: true } };

export const LongText: Story = {
  args: {
    error: 'Donaudampfschifffahrtsgesellschaftskapitän is too long: use 20 characters or fewer.',
    help: 'The name of the person who signs the contract, as it is written in the commercial register.',
    label: 'Name of the legal representative of the company in the country of the invoice',
    required: true,
  },
  decorators: [(Story) => <div style={{ inlineSize: 200 }}>{Story()}</div>],
};

const Select = (props: UseFieldProps) => (
  <select {...useField(props)}>
    <option>Lisbon</option>
    <option>Madrid</option>
  </select>
);

export const Controls: Story = {
  render: () => (
    <>
      <Field>
        <FieldLabel>Seats</FieldLabel>
        <InputGroup>
          <InputNumber defaultValue={12} max={10} />
          <InputGroupAddon>
            <InputNumberDecrement />
            <InputNumberIncrement />
          </InputGroupAddon>
        </InputGroup>
        <FieldDescription>From 1 to 10.</FieldDescription>
        <FieldError>Only 10 seats are left.</FieldError>
      </Field>
      <Field>
        <Checkbox invalid>I accept the terms</Checkbox>
        <FieldError>Accept the terms to continue.</FieldError>
      </Field>
      <Field>
        <Switch>Notifications</Switch>
        <FieldDescription>Once a day at most.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel>Dark mode</FieldLabel>
        <SwitchControl>
          <Switch />
          <SwitchThumb>A</SwitchThumb>
        </SwitchControl>
      </Field>
      <Field>
        <FieldLabel>Time zone</FieldLabel>
        <Select />
      </Field>
    </>
  ),
};

/** Several controls for one question: with their own text, and with their own Field. */
export const Group: Story = {
  render: () => (
    <>
      <FieldGroup>
        <FieldLegend>Topics (at least one)</FieldLegend>
        <Checkbox invalid>Releases</Checkbox>
        <Checkbox invalid>Events</Checkbox>
        <FieldDescription>We write once a month.</FieldDescription>
        <FieldError>Choose a topic.</FieldError>
      </FieldGroup>
      <FieldGroup>
        <FieldLegend>Price range, in euros, for each of the nights of your stay</FieldLegend>
        <Field>
          <FieldLabel>From</FieldLabel>
          <InputNumber defaultValue={80} />
        </Field>
        <Field>
          <FieldLabel>To</FieldLabel>
          <InputNumber defaultValue={90} required />
        </Field>
        <FieldError />
      </FieldGroup>
    </>
  ),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('group', { name: 'Topics (at least one)' }),
    ).toHaveAccessibleDescription('We write once a month. Choose a topic.');
  },
};

export const DisabledGroup: Story = {
  render: () => (
    <FieldGroup disabled>
      <FieldLegend>Topics</FieldLegend>
      <Checkbox defaultChecked>Releases</Checkbox>
      <Field>
        <FieldLabel>Other</FieldLabel>
        <Input />
      </Field>
    </FieldGroup>
  ),
};

/** The theme sets `display`, which must not undo the `hidden` attribute. */
export const HiddenGroup: Story = {
  render: () => <FieldGroup data-testid="group" hidden />,
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId('group')).toHaveStyle({ display: 'none' });
  },
};

/** Any content, another element, another icon and none. */
export const CustomError: Story = {
  render: () => (
    <>
      <Field>
        <FieldLabel>New password</FieldLabel>
        <Input invalid type="password" />
        <FieldError render={<ul />}>
          <li>Use 12 characters or more.</li>
          <li>Add a number.</li>
        </FieldError>
      </Field>
      <Field>
        <FieldLabel>Username</FieldLabel>
        <Input invalid />
        <FieldError>
          <strong>ada</strong> is taken. <a href="#sign-in">Sign in</a> if it is yours, or choose
          another one.
        </FieldError>
      </Field>
      <Field
        style={
          {
            '--jarl-field-error-icon':
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M8 1 15 15H1Z'/%3E%3C/svg%3E\")",
          } as CSSProperties
        }
      >
        <FieldLabel>With another icon</FieldLabel>
        <Input invalid />
        <FieldError>Write something.</FieldError>
      </Field>
      <Field style={{ '--jarl-field-error-icon-space': '0px' } as CSSProperties}>
        <FieldLabel>With no icon</FieldLabel>
        <Input invalid />
        <FieldError>Write something.</FieldError>
      </Field>
    </>
  ),
};

const Form = () => {
  const [error, setError] = useState('');

  const showError = (event: FormEvent<HTMLInputElement>) => {
    event.preventDefault();
    event.currentTarget.focus();
    setError('Write your name.');
  };

  return (
    <form onSubmit={(event) => event.preventDefault()}>
      <Field>
        <FieldLabel>Name</FieldLabel>
        <Input
          invalid={error !== ''}
          onInvalid={showError}
          onValueChange={() => setError('')}
          required
        />
        <FieldError>{error}</FieldError>
      </Field>
      <Button style={{ marginBlockStart: 12 }} type="submit">
        Send
      </Button>
    </form>
  );
};

export const Validation: Story = {
  render: () => <Form />,
  play: async ({ canvas }) => {
    const name = canvas.getByLabelText('Name');

    await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
    await expect(name).toHaveFocus();
    await expect(name).toHaveAccessibleDescription('Write your name.');
  },
};

/** The Field of the page and the ones of the dialog do not mix. */
export const InDialog: Story = {
  render: () => (
    <Field>
      <FieldLabel>Address</FieldLabel>
      <Input />
      <Dialog>
        <DialogTrigger render={<Button>Write it by parts</Button>} />
        <DialogContent>
          <DialogTitle>Address</DialogTitle>
          <div style={{ display: 'grid', gap: 16 }}>
            <Example error="Write the street." label="Street" required />
            <Example disabled label="City" />
          </div>
        </DialogContent>
      </Dialog>
    </Field>
  ),
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Write it by parts' }));
    const dialog = await getPage(canvasElement).findByRole('dialog');

    await expectVisible(dialog);
    await expect(
      getComputedStyle(canvas.getAllByText('Address')[0] as Element, '::after').content,
    ).toBe('none');
  },
};

export const RightToLeft: Story = {
  render: () => (
    <div dir="rtl" lang="ar">
      <Example error="اكتب بريدًا صالحًا." help="نرسل الفواتير إلى هنا." label="البريد" required />
    </div>
  ),
};
