import { useState } from 'react';
import { createPortal } from 'react-dom';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from '@jarl/react/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  type DialogProps,
  DialogTitle,
  DialogTrigger,
} from '@jarl/react/dialog';
import { type DialogAnimation, type DialogPlacement, dialogTheme } from '@jarl/theme';

import { expectVisible, getPage, openDialogWithKeyboard } from './play';

interface StoryProps extends DialogProps {
  animation: DialogAnimation;
  placement: DialogPlacement;
}

const StoryDialog = ({ animation, placement, ...props }: StoryProps) => (
  <Dialog {...props}>
    <DialogTrigger render={<Button />}>Open the dialog</DialogTrigger>
    <DialogContent {...dialogTheme({ animation, placement })}>
      <DialogTitle>Edit profile</DialogTitle>
      <DialogDescription>The name is shown on your public page.</DialogDescription>
      <label>
        Name <input name="name" type="text" />
      </label>
      <div className="jarl-dialog-footer">
        <DialogClose render={<Button data-variant="ghost" />}>Cancel</DialogClose>
        <DialogClose render={<Button data-variant="solid" />}>Save</DialogClose>
      </div>
    </DialogContent>
  </Dialog>
);

const meta = {
  title: 'Components/Overlays/Dialog',
  component: StoryDialog,
  parameters: { layout: 'centered' },
  argTypes: {
    animation: { control: 'select', options: ['fade', 'scale', 'none'] },
    placement: {
      control: 'select',
      options: [
        'center',
        'top',
        'bottom',
        'start',
        'end',
        'top-start',
        'top-end',
        'bottom-start',
        'bottom-end',
      ],
    },
    role: { control: 'select', options: ['dialog', 'alertdialog'] },
  },
  args: {
    animation: 'fade',
    modal: true,
    placement: 'center',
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
    await openDialogWithKeyboard(canvasElement, 'Open the dialog', { name: 'Edit profile' });
  },
};

export const NonModal: Story = {
  args: { modal: false, placement: 'bottom-end' },
  play: async ({ canvasElement }) => {
    await openDialogWithKeyboard(canvasElement, 'Open the dialog', {
      modal: false,
      name: 'Edit profile',
    });
  },
};

export const AlertDialog: Story = {
  args: { animation: 'scale', role: 'alertdialog' },
  play: async ({ canvasElement }) => {
    await openDialogWithKeyboard(canvasElement, 'Open the dialog', {
      name: 'Edit profile',
      role: 'alertdialog',
    });
  },
};

const TogetherDemo = () => {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);

  return (
    <>
      <Button
        onClick={() => {
          setOpen(true);
          setConfirming(true);
        }}
      >
        Open both
      </Button>
      <Dialog onOpenChange={setOpen} open={open}>
        <DialogContent>
          <DialogTitle>Settings</DialogTitle>
          <DialogClose render={<Button />}>Close</DialogClose>
          <Dialog onOpenChange={setConfirming} open={confirming} role="alertdialog">
            <DialogContent>
              <DialogTitle>Restore the last changes?</DialogTitle>
              <DialogDescription>They were not saved.</DialogDescription>
              <DialogClose render={<Button />}>Restore</DialogClose>
            </DialogContent>
          </Dialog>
        </DialogContent>
      </Dialog>
    </>
  );
};

/** Two dialogs that open at once: the one inside is on top, and has the focus. */
export const OpenedTogether: Story = {
  render: () => <TogetherDemo />,
  play: async ({ canvasElement }) => {
    const page = getPage(canvasElement);
    const button = page.getByRole('button', { name: 'Open both' });

    button.focus();
    await userEvent.keyboard('{Enter}');
    const restore = await page.findByRole('button', { name: 'Restore' });
    const alert = await expectVisible(page.getByRole('alertdialog'));
    const { height, left, top, width } = restore.getBoundingClientRect();
    await expect(document.elementFromPoint(left + width / 2, top + height / 2)).toBe(restore);
    await expect(restore).toHaveFocus();
    await expect(page.getByText('Close').closest('[inert]')).not.toBeNull();

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(alert).not.toBeVisible());
    await waitFor(() => expect(page.getByRole('button', { name: 'Close' })).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(button).toHaveFocus());

    await userEvent.keyboard('{Enter}');
    await expectVisible(alert);
  },
};

const IframeDemo = () => {
  const [body, setBody] = useState<HTMLElement | null>(null);

  return (
    <>
      <iframe
        ref={(frame) => setBody(frame?.contentDocument?.body ?? null)}
        style={{ blockSize: '20rem', inlineSize: 'min(30rem, 80vw)' }}
        title="Preview"
      />
      {body &&
        createPortal(
          <main>
            <button type="button">Page</button>
            <Dialog>
              <DialogTrigger>Open the dialog</DialogTrigger>
              <DialogContent>
                <DialogTitle>In an iframe</DialogTitle>
                <DialogClose>Close</DialogClose>
              </DialogContent>
            </Dialog>
          </main>,
          body,
        )}
    </>
  );
};

/** Rendered into the document of an iframe, whose elements come from another realm. */
export const InsideIframe: Story = {
  render: () => <IframeDemo />,
  play: async ({ canvasElement }) => {
    const frame = await getPage(canvasElement).findByTitle<HTMLIFrameElement>('Preview');
    const page = within((frame.contentDocument as Document).body);
    const other = await page.findByRole('button', { name: 'Page' });

    await userEvent.click(page.getByRole('button', { name: 'Open the dialog' }));
    const close = await page.findByRole('button', { name: 'Close' });
    await waitFor(() => expect(close.ownerDocument.activeElement).toBe(close));
    await expect(other.inert).toBe(true);
    await userEvent.click(close);
    await waitFor(() => expect(other.inert).toBe(false));

    // A press on the backdrop, whose target is the dialog itself.
    await userEvent.click(page.getByRole('button', { name: 'Open the dialog' }));
    await waitFor(() => expect(other.inert).toBe(true));
    const backdrop = {
      coords: { clientX: 1, clientY: 1 },
      target: close.closest('[popover]') as Element,
    };
    await userEvent.pointer([{ ...backdrop, keys: '[MouseLeft]' }]);
    await waitFor(() => expect(other.inert).toBe(false));
  },
};

/** An anti-pattern, but common: Escape and presses outside close one dialog at a time. */
export const Nested: Story = {
  render: (args) => (
    <Dialog {...args}>
      <DialogTrigger render={<Button />}>Open settings</DialogTrigger>
      <DialogContent>
        <DialogTitle>Settings</DialogTitle>
        <DialogDescription>Resetting asks for confirmation in a second dialog.</DialogDescription>
        <div className="jarl-dialog-footer">
          <Dialog role="alertdialog">
            <DialogTrigger render={<Button data-color="red" data-variant="outline" />}>
              Reset
            </DialogTrigger>
            <DialogContent>
              <DialogTitle>Reset every setting?</DialogTitle>
              <DialogDescription>They go back to their default values.</DialogDescription>
              <div className="jarl-dialog-footer">
                <DialogClose render={<Button data-variant="ghost" />}>Cancel</DialogClose>
                <DialogClose render={<Button data-color="red" />}>Reset</DialogClose>
              </div>
            </DialogContent>
          </Dialog>
          <DialogClose render={<Button />}>Close</DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  ),
  play: async ({ canvasElement }) => {
    const settings = await openDialogWithKeyboard(canvasElement, 'Open settings', {
      name: 'Settings',
    });
    const reset = await openDialogWithKeyboard(canvasElement, 'Reset', {
      name: 'Reset every setting?',
      role: 'alertdialog',
    });

    // Escape closes the top dialog only; the parent stays open and gets focus back.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(reset).not.toBeVisible());
    await expect(settings).toBeVisible();
    await waitFor(() =>
      expect(getPage(settings).getByRole('button', { name: 'Reset' })).toHaveFocus(),
    );
    await userEvent.keyboard('{Enter}');
    await expectVisible(reset);
  },
};
