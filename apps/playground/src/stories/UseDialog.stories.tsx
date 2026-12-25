import { expect, fn, userEvent, waitFor } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ReactNode } from 'react';

import { Button } from '@jarl-ui/react/button';
import { type UseDialogProps, useDialog } from '@jarl-ui/react/dialog';

import { expectVisible, getPage, openDialogWithKeyboard } from './play';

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

// Each story opens its dialog, so the axe check runs on it open.
export const Default: Story = {
  play: async ({ canvasElement }) => {
    await openDialogWithKeyboard(canvasElement, 'Open Dialog', { name: 'Dialog' });
  },
};

export const NonModal: Story = {
  args: { modal: false },
  play: async ({ canvasElement }) => {
    await openDialogWithKeyboard(canvasElement, 'Open Dialog', { modal: false, name: 'Dialog' });
  },
};

export const AlertDialog: Story = {
  args: { label: 'Delete the file?', role: 'alertdialog' },
  play: async ({ canvasElement }) => {
    await openDialogWithKeyboard(canvasElement, 'Open Delete the file?', {
      name: 'Delete the file?',
      role: 'alertdialog',
    });
  },
};

/** An anti-pattern, but common: Escape and presses outside close one dialog at a time. */
export const Nested: Story = {
  render: (args) => (
    <StoryDialog {...args} label="Outer">
      <StoryDialog label="Inner" />
    </StoryDialog>
  ),
  play: async ({ canvasElement }) => {
    const outer = await openDialogWithKeyboard(canvasElement, 'Open Outer', { name: 'Outer' });
    const inner = await openDialogWithKeyboard(canvasElement, 'Open Inner', { name: 'Inner' });

    // Escape closes the top dialog only; the outer one stays open and gets focus back.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(inner).not.toBeVisible());
    await expect(outer).toBeVisible();
    await waitFor(() =>
      expect(getPage(outer).getByRole('button', { name: 'Open Inner' })).toHaveFocus(),
    );
    await userEvent.keyboard('{Enter}');
    await expectVisible(inner);
  },
};
