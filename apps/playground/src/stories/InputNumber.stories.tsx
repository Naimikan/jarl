import { useState } from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from '@jarl-ui/react/button';
import { InputGroup, InputGroupAddon } from '@jarl-ui/react/input';
import {
  InputNumber,
  InputNumberDecrement,
  InputNumberIncrement,
  useInputNumber,
} from '@jarl-ui/react/input-number';

const meta = {
  title: 'Components/Forms/InputNumber',
  component: InputNumber,
  parameters: {
    layout: 'centered',
  },
  args: {
    'aria-label': 'Quantity',
    name: 'quantity',
    onValueChange: fn(),
    disabled: false,
    focusable: undefined,
    invalid: false,
    readOnly: false,
    enableWheelChange: false,
    keepOutOfRange: false,
  },
} satisfies Meta<typeof InputNumber>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithLimits: Story = {
  args: { defaultValue: 5, min: 0, max: 10 },
};

export const WithStepper: Story = {
  args: { defaultValue: 1, min: 0, max: 10 },
  render: (args) => (
    <InputGroup>
      <InputNumber {...args} />
      <InputGroupAddon>
        <InputNumberDecrement />
        <InputNumberIncrement />
      </InputGroupAddon>
    </InputGroup>
  ),
};

/** The shape of the stepper buttons, with the colors of each `Button`. The increase buttons are at their limit. */
export const StepperWithButton: Story = {
  args: { defaultValue: 10, min: 0, max: 10 },
  render: (args) => (
    <div style={{ display: 'grid', gap: '1rem' }}>
      {[
        <Button key="default" />,
        <Button data-variant="ghost" key="ghost" />,
        <Button data-color="blue" data-variant="outline" key="outline" />,
        <Button data-color="blue" key="solid" />,
        <Button data-variant="solid" key="neutral" />,
      ].map((button) => (
        <InputGroup key={button.key}>
          <InputNumber {...args} aria-label={`Quantity, ${button.key}`} name={undefined} />
          <InputGroupAddon>
            <InputNumberDecrement render={button} />
            <InputNumberIncrement render={button} />
          </InputGroupAddon>
        </InputGroup>
      ))}
    </div>
  ),
};

/** The space around the unit is the same with and without buttons. */
export const StepperWithUnit: Story = {
  args: { 'aria-label': 'Weight in kg', defaultValue: 70, min: 0 },
  render: (args) => (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <InputGroup>
        <InputNumber {...args} />
        <InputGroupAddon>kg</InputGroupAddon>
        <InputGroupAddon>
          <InputNumberDecrement />
          <InputNumberIncrement />
        </InputGroupAddon>
      </InputGroup>
      <InputGroup>
        <InputNumber {...args} aria-label="Weight in kg, without buttons" name={undefined} />
        <InputGroupAddon>kg</InputGroupAddon>
      </InputGroup>
    </div>
  ),
};

export const StepperOnBothSides: Story = {
  args: { defaultValue: 1, min: 0, max: 10, style: { inlineSize: '4rem', textAlign: 'center' } },
  render: (args) => (
    <InputGroup>
      <InputGroupAddon>
        <InputNumberDecrement>−</InputNumberDecrement>
      </InputGroupAddon>
      <InputNumber {...args} />
      <InputGroupAddon>
        <InputNumberIncrement>+</InputNumberIncrement>
      </InputGroupAddon>
    </InputGroup>
  ),
};

/** What does not fit goes to another row: a table with little room, or a phone with large text. */
export const GroupsWithNoRoom: Story = {
  args: { defaultValue: 10, min: 0, max: 10 },
  render: (args) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'start' }}>
      <InputGroup style={{ inlineSize: 96 }}>
        <InputNumber {...args} />
        <InputGroupAddon>
          <InputNumberDecrement />
          <InputNumberIncrement />
        </InputGroupAddon>
      </InputGroup>
      <InputGroup style={{ inlineSize: 96 }}>
        <InputNumber {...args} />
        <InputGroupAddon>kg</InputGroupAddon>
        <InputGroupAddon>
          <InputNumberDecrement />
          <InputNumberIncrement />
        </InputGroupAddon>
      </InputGroup>
      <InputGroup style={{ inlineSize: 96 }}>
        <InputGroupAddon>
          <InputNumberDecrement />
        </InputGroupAddon>
        <InputNumber {...args} />
        <InputGroupAddon>
          <InputNumberIncrement />
        </InputGroupAddon>
      </InputGroup>
    </div>
  ),
};

export const Decimals: Story = {
  args: { 'aria-label': 'Weight', defaultValue: 2.5, min: 0, step: 0.05, largeStep: 1 },
};

export const Currency: Story = {
  args: {
    'aria-label': 'Price',
    defaultValue: 1234.5,
    format: { style: 'currency', currency: 'EUR' },
    step: 0.01,
  },
};

export const Percent: Story = {
  args: {
    'aria-label': 'Discount',
    defaultValue: 0.15,
    format: { style: 'percent' },
    min: 0,
    max: 1,
    step: 0.01,
  },
};

export const Locale: Story = {
  args: {
    'aria-label': 'Price',
    defaultValue: 1234.5,
    format: { style: 'currency', currency: 'EUR' },
    locale: 'de-DE',
    step: 0.01,
  },
};

export const LocaleDigits: Story = {
  args: { 'aria-label': 'Quantity', defaultValue: 1234.5, locale: 'ar-EG', step: 0.5 },
};

export const WithUnit: Story = {
  args: { 'aria-label': 'Height', 'aria-describedby': 'story-height-unit', defaultValue: 180 },
  render: (args) => (
    <InputGroup>
      <InputNumber {...args} />
      <InputGroupAddon id="story-height-unit">cm</InputGroupAddon>
    </InputGroup>
  ),
};

export const Disabled: Story = {
  args: { defaultValue: 4, disabled: true },
  render: WithStepper.render,
};

export const DisabledFocusable: Story = {
  args: { defaultValue: 4, disabled: true, focusable: true },
  render: WithStepper.render,
};

export const ReadOnly: Story = {
  args: { defaultValue: 4, readOnly: true },
  render: WithStepper.render,
};

const InvalidTextForm = () => {
  const [error, setError] = useState(false);

  return (
    <form data-testid="form">
      <InputGroup>
        <InputNumber
          aria-describedby={error ? 'invalid-text-error' : undefined}
          aria-label="Quantity"
          locale="en-US"
          name="quantity"
          onBlur={(event) => setError(event.currentTarget.validity.patternMismatch)}
          onInvalid={(event) => setError(event.currentTarget.validity.patternMismatch)}
        />
        <InputGroupAddon>
          <InputNumberDecrement />
          <InputNumberIncrement />
        </InputGroupAddon>
      </InputGroup>
      {error && <p id="invalid-text-error">Enter a number, such as 12.5.</p>}
    </form>
  );
};

/** A text that is not a number stays, marked as invalid, and the browser does not submit the form. */
export const InvalidText: Story = {
  render: () => <InvalidTextForm />,
  play: async ({ canvas }) => {
    const field = canvas.getByRole('spinbutton');

    await userEvent.type(field, '1.2.3');
    await expect(field).toHaveAttribute('aria-invalid', 'false');

    await userEvent.tab();
    await expect(field).toHaveValue('1.2.3');
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    await expect(field).toHaveAccessibleDescription('Enter a number, such as 12.5.');
    await expect((canvas.getByTestId('form') as HTMLFormElement).checkValidity()).toBe(false);
  },
};

/** With `keepOutOfRange`, a number out of the limits stays as an error, and the browser does not submit the form. */
export const OutOfRange: Story = {
  args: { keepOutOfRange: true, locale: 'en-US', max: 12, min: 1 },
  render: (args) => <form data-testid="form">{WithStepper.render?.(args, {} as never)}</form>,
  play: async ({ canvas }) => {
    const field = canvas.getByRole('spinbutton');
    const form = canvas.getByTestId('form') as HTMLFormElement;

    await userEvent.type(field, '0');
    await expect(field).toHaveAttribute('aria-invalid', 'false');
    await userEvent.clear(field);
    await userEvent.type(field, '500');
    await userEvent.tab();
    await expect(field).toHaveValue('500');
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    await expect(form.checkValidity()).toBe(false);
  },
};

export const Invalid: Story = {
  args: { defaultValue: 0, invalid: true },
};

const ControlledStory = () => {
  const [value, setValue] = useState<number | null>(3);

  return (
    <div style={{ display: 'grid', gap: 6 }}>
      <InputNumber aria-label="Controlled" onValueChange={setValue} value={value} />
      <output>Value: {String(value)}</output>
    </div>
  );
};

export const Controlled: Story = {
  render: () => <ControlledStory />,
};

const FormStory = () => {
  const [submitted, setSubmitted] = useState('');

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(new URLSearchParams(new FormData(event.currentTarget) as never).toString());
      }}
      style={{ display: 'grid', gap: 6 }}
    >
      <label htmlFor="story-form-price">Price</label>
      <InputNumber
        defaultValue={1234.5}
        format={{ style: 'currency', currency: 'EUR' }}
        id="story-form-price"
        name="price"
        required
      />
      <div style={{ display: 'flex', gap: 6 }}>
        <button type="submit">Submit</button>
        <button type="reset">Reset</button>
      </div>
      <output>{submitted}</output>
    </form>
  );
};

export const FormSubmit: Story = {
  render: () => <FormStory />,
};

const LimitsForm = () => {
  const [submitted, setSubmitted] = useState('');

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(String(new FormData(event.currentTarget).get('guests')));
      }}
    >
      <InputNumber aria-label="Guests" max={12} min={1} name="guests" required />
      <button type="submit">Submit</button>
      <output>{submitted}</output>
    </form>
  );
};

/**
 * Enter submits with the focus in the field: the value is brought within the limits first. A text that is
 * not a number stops it.
 */
export const SubmitWithEnter: Story = {
  render: () => <LimitsForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole('spinbutton');

    await userEvent.type(field, '-{Enter}');
    await expect(canvas.getByRole('status')).toHaveTextContent('');
    await userEvent.clear(field);
    await userEvent.type(field, '99{Enter}');
    await expect(canvas.getByRole('status')).toHaveTextContent('12');
  },
};

/** A typed number is rounded to what the format shows, so the form gets what the user sees. */
export const RoundedToFormat: Story = {
  args: {
    format: { style: 'currency', currency: 'EUR' },
    locale: 'en-US',
    name: 'price',
    step: 0.01,
  },
  play: async ({ canvas, canvasElement }) => {
    const field = canvas.getByRole('spinbutton');

    await userEvent.type(field, '1.239');
    await userEvent.tab();

    await expect(field).toHaveValue('€1.24');
    await expect(canvasElement.querySelector('[name="price"]')).toHaveValue('1.24');
  },
};

const HookStory = () => {
  const { inputProps, hiddenInputProps, increment, decrement, canIncrement, canDecrement } =
    useInputNumber({ defaultValue: 3, min: 0, max: 5, name: 'rating' });

  return (
    <div style={{ display: 'flex', gap: 6 }}>
      <button disabled={!canDecrement} onClick={decrement} type="button">
        −
      </button>
      <input aria-label="Rating" className="jarl-input" {...inputProps} />
      {hiddenInputProps && <input {...hiddenInputProps} />}
      <button disabled={!canIncrement} onClick={increment} type="button">
        +
      </button>
    </div>
  );
};

export const Hook: Story = {
  render: () => <HookStory />,
};

/** The theme sets `display`, which must not undo the `hidden` attribute. */
export const HiddenStepper: Story = {
  render: (args) => (
    <InputGroup>
      <InputNumber {...args} />
      <InputGroupAddon>
        <InputNumberDecrement hidden>Less</InputNumberDecrement>
        <InputNumberIncrement />
      </InputGroupAddon>
    </InputGroup>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Less')).toHaveStyle({ display: 'none' });
    // The line between the two buttons goes with it.
    await expect(canvas.getByRole('button', { name: 'Increase' })).toHaveStyle({
      borderInlineStartWidth: '0px',
    });
  },
};
