import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { Button, type ButtonProps, useButton } from '@jarl/react/button';

// Only the props this demo needs. Typing it with the full `ButtonProps` would drag in ~280
// <button>-specific props (their handlers are typed for HTMLButtonElement) that do not fit a <div>.
type NonNativeButtonProps = Pick<ButtonProps, 'children' | 'disabled' | 'focusable' | 'onClick'>;

const NonNativeButton = ({ children, ...props }: NonNativeButtonProps) => {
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
