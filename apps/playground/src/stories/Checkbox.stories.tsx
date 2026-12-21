import { fn } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { Checkbox, type CheckboxProps, useCheckbox } from '@jarl/react/checkbox';

// Only the props this demo needs. The full `CheckboxProps` carries <input>-specific props whose handlers
// are typed for HTMLInputElement and do not fit a <div>.
type NonNativeCheckboxProps = Pick<
  CheckboxProps,
  'children' | 'defaultChecked' | 'disabled' | 'focusable' | 'indeterminate' | 'invalid'
> & { onCheckedChange?: (checked: boolean) => void };

const NonNativeCheckbox = ({ children, ...props }: NonNativeCheckboxProps) => {
  const checkboxProps = useCheckbox({ nativeInput: false, ...props });

  return (
    <div {...checkboxProps} style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
      <span aria-hidden="true" className="jarl-checkbox" data-state={checkboxProps['data-state']} />
      {children}
    </div>
  );
};

const meta = {
  title: 'Components/Forms/Checkbox',
  component: Checkbox,
  parameters: {
    layout: 'centered',
  },
  args: {
    children: 'Checkbox label',
    onCheckedChange: fn(),
    disabled: false,
    focusable: undefined,
    indeterminate: false,
    invalid: false,
  },
} satisfies Meta<typeof Checkbox>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Checked: Story = {
  args: { defaultChecked: true },
};

export const Indeterminate: Story = {
  args: { indeterminate: true },
};

export const Invalid: Story = {
  args: { invalid: true },
};

export const WithoutLabel: Story = {
  args: { children: undefined, 'aria-label': 'Checkbox without a visible label' },
};

export const LongLabel: Story = {
  args: {
    children:
      'I have read the terms of service and the privacy policy, and I accept both of them in full',
  },
  decorators: [(Story) => <div style={{ maxInlineSize: '20rem' }}>{Story()}</div>],
};

export const Disabled: Story = {
  args: { disabled: true },
};

export const DisabledFocusable: Story = {
  args: { disabled: true, focusable: true },
};

export const NonNative: Story = {
  render: ({ disabled, focusable, indeterminate, invalid, onCheckedChange }) => (
    <NonNativeCheckbox
      disabled={disabled}
      focusable={focusable}
      indeterminate={indeterminate}
      invalid={invalid}
      onCheckedChange={onCheckedChange}
    >
      Non-native checkbox
    </NonNativeCheckbox>
  ),
};
