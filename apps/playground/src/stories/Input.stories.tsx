import { fn } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from '@jarl/react/button';
import { Input, InputGroup, InputGroupAddon, useInput } from '@jarl/react/input';

const meta = {
  title: 'Components/Forms/Input',
  component: Input,
  parameters: {
    layout: 'centered',
  },
  args: {
    'aria-label': 'Name',
    name: 'name',
    onValueChange: fn(),
    disabled: false,
    focusable: undefined,
    invalid: false,
    readOnly: false,
  },
} satisfies Meta<typeof Input>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithLabel: Story = {
  args: { 'aria-label': undefined, id: 'story-email', type: 'email', autoComplete: 'email' },
  render: (args) => (
    <div style={{ display: 'grid', gap: 6 }}>
      <label htmlFor="story-email">Email</label>
      <Input {...args} />
    </div>
  ),
};

export const Placeholder: Story = {
  args: { placeholder: 'For example, Girona' },
};

export const Disabled: Story = {
  args: { defaultValue: 'Jarl', disabled: true },
};

export const DisabledAndFocusable: Story = {
  args: { defaultValue: 'WELCOME10', disabled: true, focusable: true },
};

export const ReadOnly: Story = {
  args: { defaultValue: '4815162342', readOnly: true },
};

export const Invalid: Story = {
  args: { 'aria-describedby': 'story-error', defaultValue: 'admin', invalid: true },
  render: (args) => (
    <div style={{ display: 'grid', gap: 6 }}>
      <Input {...args} />
      <p id="story-error">That username is taken.</p>
    </div>
  ),
};

export const GroupWithText: Story = {
  args: { 'aria-label': 'Price', 'aria-describedby': 'story-currency', inputMode: 'decimal' },
  render: (args) => (
    <InputGroup>
      <InputGroupAddon id="story-currency">€</InputGroupAddon>
      <Input {...args} />
    </InputGroup>
  ),
};

export const GroupWithButton: Story = {
  args: { 'aria-label': 'Coupon' },
  render: (args) => (
    <InputGroup>
      <Input {...args} />
      <InputGroupAddon>
        <Button type="button">Apply</Button>
      </InputGroupAddon>
    </InputGroup>
  ),
};

export const GroupDisabled: Story = {
  args: { 'aria-label': 'Weight', defaultValue: '12', disabled: true },
  render: (args) => (
    <InputGroup>
      <Input {...args} />
      <InputGroupAddon>kg</InputGroupAddon>
    </InputGroup>
  ),
};

const TextArea = (props: { 'aria-label': string; invalid?: boolean; disabled?: boolean }) => {
  const inputProps = useInput<HTMLTextAreaElement, typeof props>(props);

  return <textarea className="jarl-input" rows={3} {...inputProps} />;
};

export const HookOnTextarea: Story = {
  render: (args) => (
    <TextArea aria-label="Comment" disabled={args.disabled} invalid={args.invalid} />
  ),
};
