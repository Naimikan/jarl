import { useState } from 'react';
import { createPortal } from 'react-dom';
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from '@jarl-ui/react/button';
import { Checkbox } from '@jarl-ui/react/checkbox';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  type DialogProps,
  DialogTitle,
  DialogTrigger,
} from '@jarl-ui/react/dialog';
import { useAnchored } from '@jarl-ui/react/floating';
import { Input } from '@jarl-ui/react/input';
import { InputNumber } from '@jarl-ui/react/input-number';
import { type DialogAnimation, type DialogPlacement, dialogTheme } from '@jarl-ui/theme';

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

/** In dark mode a dialog is lighter than the page: the controls have to stand out on it too. */
export const Controls: Story = {
  render: (args) => (
    <Dialog {...args}>
      <DialogTrigger render={<Button />}>Edit the project</DialogTrigger>
      <DialogContent>
        <DialogTitle>Project</DialogTitle>
        <div style={{ display: 'grid', gap: 12 }}>
          <Input aria-label="Name" placeholder="Name" />
          <Input aria-label="Address" defaultValue="Not an address" invalid />
          <Input aria-label="Owner" defaultValue="Ada" readOnly />
          <Input aria-label="Plan" defaultValue="Free" disabled />
          <InputNumber aria-label="Seats" defaultValue={3} />
          <Checkbox defaultChecked>Public</Checkbox>
          <Checkbox invalid>Accept the terms</Checkbox>
          <Checkbox disabled>Archived</Checkbox>
        </div>
        <div className="jarl-dialog-footer">
          <Button data-color="gray" data-variant="ghost">
            Help
          </Button>
          <Button data-color="blue" data-variant="outline">
            Preview
          </Button>
          <DialogClose render={<Button data-variant="outline" />}>Cancel</DialogClose>
          <Button data-variant="solid" disabled>
            Save
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  ),
  play: async ({ canvasElement }) => {
    await openDialogWithKeyboard(canvasElement, 'Edit the project', { name: 'Project' });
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

const SiblingDemo = () => {
  const [open, setOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <>
      <Dialog onOpenChange={setSettingsOpen} open={settingsOpen}>
        <DialogTrigger render={<Button />}>Open settings</DialogTrigger>
        <DialogContent>
          <DialogTitle>Settings</DialogTitle>
          <Button onClick={() => setOpen(true)}>Show the help</Button>
        </DialogContent>
      </Dialog>
      <Dialog onOpenChange={setOpen} open={open}>
        <DialogContent>
          <DialogTitle>Help</DialogTitle>
          <DialogClose render={<Button />}>Close the help</DialogClose>
          <DialogClose onClick={() => setSettingsOpen(false)} render={<Button />}>
            Close both
          </DialogClose>
        </DialogContent>
      </Dialog>
    </>
  );
};

/** A dialog opened from another one, but rendered next to it. */
export const OpenedFromAnother: Story = {
  render: () => <SiblingDemo />,
  play: async ({ canvasElement }) => {
    const page = getPage(canvasElement);

    const settings = page.getByRole('button', { name: 'Open settings' });

    await userEvent.click(settings);
    const show = await page.findByRole('button', { name: 'Show the help' });
    await waitFor(() => expect(show).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    const close = await page.findByRole('button', { name: 'Close the help' });
    await waitFor(() => expect(close).toHaveFocus());

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(show).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(close).toHaveFocus());

    await userEvent.click(page.getByRole('button', { name: 'Close both' }));
    await waitFor(() => expect(show).not.toBeVisible());
    await expect(settings).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(show).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(close).toHaveFocus());
    await expectVisible(page.getByRole('dialog', { name: 'Help' }));
  },
};

/** The last stop is a scroll area, which the keyboard scrolls. The disabled fieldset after it is none. */
export const ScrollAreaAndDisabledFieldset: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger render={<Button />}>Open the terms</DialogTrigger>
      <DialogContent>
        <DialogTitle>Terms</DialogTitle>
        <DialogClose render={<Button />}>Close</DialogClose>
        <div data-testid="terms" style={{ blockSize: '6rem', overflow: 'auto' }}>
          <p style={{ blockSize: '20rem' }}>The terms of the service.</p>
          <button hidden type="button">
            Print
          </button>
        </div>
        <fieldset disabled>
          <Button>Accept</Button>
        </fieldset>
      </DialogContent>
    </Dialog>
  ),
  play: async ({ canvasElement }) => {
    const page = getPage(canvasElement);

    await userEvent.click(page.getByRole('button', { name: 'Open the terms' }));
    const close = await page.findByRole('button', { name: 'Close' });
    await waitFor(() => expect(close).toHaveFocus());
    const terms = page.getByTestId('terms');

    // `userEvent.tab` does not know scroll areas: send the key alone. False: it is not left to the browser.
    await expect(fireEvent.keyDown(close, { key: 'Tab' })).toBe(false);
    await expect(terms).toHaveFocus();
    await expect(fireEvent.keyDown(terms, { key: 'Tab' })).toBe(false);
    await expect(close).toHaveFocus();
    await expect(fireEvent.keyDown(close, { key: 'Tab', shiftKey: true })).toBe(false);
    await expect(terms).toHaveFocus();
    await expect(fireEvent.keyDown(terms, { key: 'Tab' })).toBe(false);
    await expect(close).toHaveFocus();
    await expectVisible(page.getByRole('dialog'));
  },
};

const addLayout = (host: HTMLElement | null) => {
  if (host && !host.shadowRoot) {
    host.attachShadow({ mode: 'open' }).innerHTML =
      '<nav aria-label="Layout">Navigation</nav><main><slot></slot></main>';
  }
};

/** In the slot of a web component: what it shows around the slot is inert too. */
export const InsideWebComponent: Story = {
  render: () => (
    <div data-testid="layout" ref={addLayout}>
      <Dialog>
        <DialogTrigger render={<Button />}>Open the dialog</DialogTrigger>
        <DialogContent>
          <DialogTitle>In a slot</DialogTitle>
          <DialogClose render={<Button />}>Close</DialogClose>
        </DialogContent>
      </Dialog>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const page = getPage(canvasElement);
    const shadow = page.getByTestId('layout').shadowRoot as ShadowRoot;
    const nav = shadow.querySelector('nav') as HTMLElement;

    await userEvent.click(page.getByRole('button', { name: 'Open the dialog' }));
    const close = await page.findByRole('button', { name: 'Close' });
    await waitFor(() => expect(close).toHaveFocus());
    await expect(nav.inert).toBe(true);
    await expect(close.closest('[inert]')).toBeNull();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(nav.inert).toBe(false));
  },
};

const MenuDemo = ({ onlyWhileOpen = false }: { onlyWhileOpen?: boolean }) => {
  const [open, setOpen] = useState(false);
  const menu = useAnchored({ initialFocus: 'first', openOn: 'click' });

  return (
    <>
      <Button {...menu.getTriggerProps()} aria-expanded={menu.open}>
        Actions
      </Button>
      {menu.open || !onlyWhileOpen ? (
        <div {...menu.getFloatingProps()}>
          <Button
            onClick={() => {
              menu.setOpen(false);
              setOpen(true);
            }}
          >
            Rename
          </Button>
        </div>
      ) : null}
      <Dialog onOpenChange={setOpen} open={open}>
        <DialogContent>
          <DialogTitle>Rename the file</DialogTitle>
          <DialogClose render={<Button />}>Cancel</DialogClose>
        </DialogContent>
      </Dialog>
    </>
  );
};

/** Opened from a panel that closes: the focus goes back to the button of the panel. */
export const OpenedFromMenu: Story = {
  render: () => <MenuDemo />,
  play: async ({ canvasElement }) => {
    const page = getPage(canvasElement);
    const actions = page.getByRole('button', { name: 'Actions' });

    actions.focus();
    await userEvent.keyboard('{Enter}');
    const rename = await page.findByRole('button', { name: 'Rename' });
    await waitFor(() => expect(rename).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    const cancel = await page.findByRole('button', { name: 'Cancel' });
    await waitFor(() => expect(cancel).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(actions).toHaveFocus());
  },
};

const openRename = async (canvasElement: HTMLElement) => {
  const page = getPage(canvasElement);

  await userEvent.click(page.getByRole('button', { name: 'Actions' }));
  const rename = await page.findByRole('button', { name: 'Rename' });
  await waitFor(() => expect(rename).toHaveFocus());
  await userEvent.click(rename);
  await waitFor(() => expect(page.getByRole('button', { name: 'Cancel' })).toHaveFocus());
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(page.getByRole('button', { name: 'Actions' })).toHaveFocus());
};

/** The same, when the panel is rendered only while it is open. */
export const OpenedFromMenuThatUnmounts: Story = {
  render: () => <MenuDemo onlyWhileOpen />,
  play: ({ canvasElement }) => openRename(canvasElement),
};

/** The same, when a click does not focus the button of the panel, as in Safari. */
export const OpenedFromMenuWithoutFocus: Story = {
  render: () => <MenuDemo />,
  play: async ({ canvasElement }) => {
    const keepFocus = (event: Event) => event.preventDefault();

    canvasElement.addEventListener('mousedown', keepFocus);
    await openRename(canvasElement);
    canvasElement.removeEventListener('mousedown', keepFocus);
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
