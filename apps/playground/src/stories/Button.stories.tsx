import { expect, fn } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react-vite';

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
  title: 'Components/Actions/Button',
  component: Button,
  parameters: {
    layout: 'centered',
  },
  args: {
    onClick: fn(),
    children: 'Button',
    disabled: false,
  },
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const NonNative: Story = {
  render: (args) => <NonNativeButton {...args} />,
};

/** The theme sets `display`, which must not undo the `hidden` attribute. */
export const Hidden: Story = {
  render: (args) => (
    <>
      <Button {...args} hidden />
      <a className="jarl-button" hidden href="#hidden">
        Pricing
      </a>
    </>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Button')).toHaveStyle({ display: 'none' });
    await expect(canvas.getByText('Pricing')).toHaveStyle({ display: 'none' });
  },
};
