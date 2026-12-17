import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { Button, type ButtonProps, useButton } from '@jarl/react/button';

const NonNativeButton = ({ children, ref: _ref, ...props }: ButtonProps) => {
  const buttonProps = useButton({ nativeButton: false, ...props });

  return (
    <div className="jarl-button" {...buttonProps}>
      {children}
    </div>
  );
};

const meta = {
  title: 'JARL/Button',
  component: Button,
  parameters: {
    layout: 'centered',
  },
  args: {
    onClick: fn(),
    children: 'Button',
    disabled: false,
    focusable: true,
  },
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const NonNative: Story = {
  render: (args) => <NonNativeButton {...args} />,
};
