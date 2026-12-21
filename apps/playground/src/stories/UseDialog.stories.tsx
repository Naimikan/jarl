import { fn } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ReactNode } from 'react';

import { Button } from '@jarl/react/button';
import { type UseDialogProps, useDialog } from '@jarl/react/dialog';

import './UseDialog.stories.css';

interface StoryDialogProps extends UseDialogProps {
  children?: ReactNode;
  label: string;
}

const StoryDialog = ({ children, label, ...options }: StoryDialogProps) => {
  const { getCloseProps, getDescriptionProps, getDialogProps, getTitleProps, getTriggerProps } =
    useDialog(options);

  return (
    <>
      <Button {...getTriggerProps()}>Open {label}</Button>
      <div className="story-dialog" {...getDialogProps()}>
        <h2 {...getTitleProps()}>{label}</h2>
        <p {...getDescriptionProps()}>Escape, a press on the backdrop or Close dismisses it.</p>
        <label>
          Name <input type="text" />
        </label>
        {children}
        <Button {...getCloseProps()}>Close {label}</Button>
      </div>
    </>
  );
};

const meta = {
  title: 'Components/Overlays/useDialog',
  component: StoryDialog,
  parameters: { layout: 'centered' },
  args: {
    label: 'Dialog',
    modal: true,
    role: 'dialog',
    onOpenChange: fn(),
    onOpened: fn(),
    onClosed: fn(),
  },
} satisfies Meta<typeof StoryDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const NonModal: Story = { args: { modal: false } };

export const AlertDialog: Story = { args: { label: 'Delete the file?', role: 'alertdialog' } };

/** An anti-pattern, but common: Escape and presses outside close one dialog at a time. */
export const Nested: Story = {
  render: (args) => (
    <StoryDialog {...args} label="Outer">
      <StoryDialog label="Inner" />
    </StoryDialog>
  ),
};
