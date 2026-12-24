import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import type { ReactNode } from 'react';

import { Dialog, DialogContent, DialogTrigger } from '@/components/dialog';

import { useFloating } from './useFloating';

// Dialogs and popovers of the browser or of another library, which are not on the stack of Jarl. Only a
// real Escape reaches them.

const Panel = ({ children }: { children?: ReactNode }) => {
  const { getFloatingProps, getTriggerProps, open, setOpen } = useFloating();

  return (
    <>
      <button type="button" {...getTriggerProps({ onClick: () => setOpen(!open) })}>
        Open panel
      </button>
      <div {...getFloatingProps()} data-testid="panel">
        <p>Text of the panel</p>
        {children}
      </div>
    </>
  );
};

const NativeDialog = ({ children }: { children?: ReactNode }) => (
  <>
    <button
      onClick={(event) => (event.currentTarget.nextElementSibling as HTMLDialogElement).showModal()}
      type="button"
    >
      Open native
    </button>
    <dialog data-testid="native">
      <p>Text of the dialog</p>
      <button type="button">In the dialog</button>
      {children}
    </dialog>
  </>
);

const TriggerInPopover = () => {
  const { getFloatingProps, getTriggerProps, open, setOpen } = useFloating();

  return (
    <>
      <div data-testid="popover" popover="auto">
        <button type="button" {...getTriggerProps({ onClick: () => setOpen(!open) })}>
          Open panel
        </button>
      </div>
      <div {...getFloatingProps()} data-testid="panel" style={{ top: 300 }}>
        Text of the panel
      </div>
    </>
  );
};

const button = (name: string) => page.getByRole('button', { name, exact: true });
const get = (testId: string) => page.getByTestId(testId).element();
const isOpen = (testId: string) => get(testId).matches(':popover-open, dialog:modal');
const expectOpen = (testId: string) => vi.waitFor(() => expect(isOpen(testId)).toBe(true));
const expectClosed = (testId: string) => vi.waitFor(() => expect(isOpen(testId)).toBe(false));
const pressEscape = () => userEvent.keyboard('{Escape}');

describe('dialogs and popovers that Jarl did not open', () => {
  describe('a native modal dialog opened from a floating element', () => {
    it.each([
      ['inside it', () => button('In the dialog').click(), 'In the dialog'],
      ['on the body', () => (document.activeElement as HTMLElement).blur(), undefined],
    ])('closes first on Escape, with the focus %s', async (_name, moveFocus, focused) => {
      const onClick = vi.fn();

      render(
        <>
          <button onClick={onClick} type="button">
            Page
          </button>
          <Panel>
            <NativeDialog />
          </Panel>
        </>,
      );
      await button('Open panel').click();
      await expectOpen('panel');
      await button('Open native').click();
      await expectOpen('native');
      await moveFocus();
      expect(document.activeElement).toBe(focused ? button(focused).element() : document.body);

      await pressEscape();
      await expectClosed('native');
      expect(isOpen('panel')).toBe(true);

      await pressEscape();
      await expectClosed('panel');
      await button('Page').click();
      expect(onClick).toHaveBeenCalledOnce();
    });

    it('closes before a modal Dialog too, and the page takes presses after both', async () => {
      const onClick = vi.fn();

      render(
        <>
          <button onClick={onClick} type="button">
            Page
          </button>
          <Dialog>
            <DialogTrigger>Open dialog</DialogTrigger>
            <DialogContent aria-label="Settings" data-testid="dialog">
              <NativeDialog />
            </DialogContent>
          </Dialog>
        </>,
      );
      await button('Open dialog').click();
      await expectOpen('dialog');
      await button('Open native').click();
      await expectOpen('native');

      await pressEscape();
      await expectClosed('native');
      expect(isOpen('dialog')).toBe(true);
      expect(button('Open native').element()).toHaveFocus();

      await pressEscape();
      await expectClosed('dialog');
      await button('Page').click();
      expect(onClick).toHaveBeenCalledOnce();
    });
  });

  it('closes a floating element before the native modal dialog it is in', async () => {
    render(
      <NativeDialog>
        <Panel />
      </NativeDialog>,
    );
    await button('Open native').click();
    await expectOpen('native');
    await button('Open panel').click();
    await expectOpen('panel');

    await pressEscape();
    await expectClosed('panel');
    expect(isOpen('native')).toBe(true);

    await pressEscape();
    await expectClosed('native');
  });

  it('closes a floating element before the modal dialog of the web component it is slotted in', async () => {
    let dialog: HTMLDialogElement | null = null;
    const addDialog = (host: HTMLElement | null) => {
      if (host && !host.shadowRoot) {
        const root = host.attachShadow({ mode: 'open' });

        root.innerHTML = '<dialog><slot></slot></dialog>';
        dialog = root.querySelector('dialog');
        dialog?.showModal();
      }
    };

    render(
      <div ref={addDialog}>
        <Panel />
      </div>,
    );
    await button('Open panel').click();
    await expectOpen('panel');

    await pressEscape();
    await expectClosed('panel');
    expect(dialog).toHaveProperty('open', true);

    await pressEscape();
    await vi.waitFor(() => expect(dialog).toHaveProperty('open', false));
  });

  it('closes a floating element before the popover its trigger is in', async () => {
    render(<TriggerInPopover />);
    (get('popover') as HTMLElement).showPopover();
    await button('Open panel').click();
    await expectOpen('panel');
    // A click does not focus a button in Safari.
    (button('Open panel').element() as HTMLElement).focus();
    expect(isOpen('popover')).toBe(true);

    await pressEscape();
    await expectClosed('panel');
    expect(isOpen('popover')).toBe(true);

    await pressEscape();
    await expectClosed('popover');
  });
});
