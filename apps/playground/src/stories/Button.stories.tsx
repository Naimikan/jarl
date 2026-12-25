import { expect, fn } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button, type ButtonProps, useButton } from '@jarl-ui/react/button';

import { expectSameLook } from './play';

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

const longText = 'Save the changes and send a copy to everyone in the team';

/** A text with no room wraps, so nothing is cut off (WCAG 1.4.10). Short buttons in a row do not. */
export const LongText: Story = {
  render: (args) => (
    <div data-testid="screen" style={{ inlineSize: 288 }}>
      <Button {...args}>{longText}</Button>
      <Button {...args}>
        <svg aria-hidden="true" data-testid="icon" height="16" viewBox="0 0 16 16" width="16">
          <circle cx="8" cy="8" fill="currentColor" r="8" />
        </svg>
        Archive the project and everything that is in it
      </Button>
      <div style={{ display: 'flex', gap: 8 }}>
        <Button {...args}>Save changes</Button>
        <Button {...args}>Discard them</Button>
        <Button {...args}>Preview</Button>
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const screen = canvas.getByTestId('screen').getBoundingClientRect();
    const height = canvas.getByRole('button', { name: 'Preview' }).offsetHeight;

    const button = canvas.getByRole('button', { name: longText });

    await expect(button.getBoundingClientRect().right).toBeLessThanOrEqual(screen.right);
    await expect(button.scrollWidth).toBeLessThanOrEqual(button.clientWidth);
    await expect(button.offsetHeight).toBeGreaterThan(height);
    await expect(canvas.getByRole('button', { name: 'Save changes' }).offsetHeight).toBe(height);
    await expect(canvas.getByTestId('icon').getBoundingClientRect().width).toBe(16);
  },
};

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

/** The browser disables the controls of a disabled fieldset, and React does not see it. */
export const InDisabledFieldset: Story = {
  render: (args) => (
    <>
      <fieldset disabled>
        <Button {...args}>Default</Button>
        <Button {...args} data-variant="solid">
          Solid
        </Button>
        <Button {...args} data-color="blue">
          Blue
        </Button>
      </fieldset>
      <Button disabled>Default disabled</Button>
      <Button data-variant="solid" disabled>
        Solid disabled
      </Button>
      <Button data-color="blue" disabled>
        Blue disabled
      </Button>
    </>
  ),
  play: async ({ canvas }) => {
    for (const name of ['Default', 'Solid', 'Blue']) {
      await expectSameLook(
        canvas.getByRole('button', { name }),
        canvas.getByRole('button', { name: `${name} disabled` }),
      );
    }
  },
};
