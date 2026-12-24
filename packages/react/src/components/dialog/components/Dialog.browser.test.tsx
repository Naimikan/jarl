import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { page, server, userEvent } from 'vitest/browser';

import { centerOf, dragMouse, HAS_TOUCH, pressAt, tapAt } from '@/__tests__/input.test-utils';
import { useFloating } from '@/utilities/floating';

import { Dialog } from './Dialog';
import { DialogClose } from './DialogClose';
import { DialogContent } from './DialogContent';
import { DialogTitle } from './DialogTitle';
import { DialogTrigger } from './DialogTrigger';
import type { DialogProps } from '../types/Dialog.types';

const button = (name: string) => page.getByRole('button', { name, exact: true });
const dialog = (name: string) =>
  page.getByRole('dialog', { name, exact: true, includeHidden: true }).element();
const isShown = (element: Element) => element.matches(':popover-open');

const open = async (name: string) => {
  await button(`Open ${name}`).click();
  await vi.waitFor(() => {
    expect(isShown(dialog(name))).toBe(true);
    expect(dialog(name)).not.toHaveAttribute('data-starting-style');
  });

  return dialog(name);
};

const expectHidden = (element: Element) => vi.waitFor(() => expect(isShown(element)).toBe(false));

const Settings = ({ children, ...props }: DialogProps) => (
  <Dialog {...props}>
    <DialogTrigger>Open Settings</DialogTrigger>
    <DialogContent>
      <DialogTitle>Settings</DialogTitle>
      {children}
      <DialogClose>Close</DialogClose>
    </DialogContent>
  </Dialog>
);

const Menu = () => {
  const { getFloatingProps, getTriggerProps, open: isOpen, setOpen } = useFloating();

  return (
    <>
      <button type="button" {...getTriggerProps({ onClick: () => setOpen(!isOpen) })}>
        Open menu
      </button>
      <div {...getFloatingProps()} data-testid="menu">
        Menu
      </div>
    </>
  );
};

const ScrollArea = ({ label = 'Text', tabIndex }: { label?: string; tabIndex?: 0 }) => (
  <section aria-label={label} style={{ blockSize: 50, overflow: 'auto' }} tabIndex={tabIndex}>
    <p style={{ blockSize: 500 }}>Long text</p>
  </section>
);

/** The names of what takes the focus with each Tab, without the repeated ones. */
const tabThrough = async (presses: number, shift = false) => {
  const names: (string | null)[] = [];

  for (let press = 0; press < presses; press += 1) {
    await userEvent.tab({ shift });

    const active = document.activeElement;
    const name = active?.getAttribute('aria-label') ?? active?.textContent ?? null;

    if (name !== names.at(-1)) {
      names.push(name);
    }
  }

  return names;
};

describe('Dialog in a browser', () => {
  it('keeps Tab inside, in both directions, past controls that cannot take the focus', async () => {
    render(
      <>
        <button type="button">Before</button>
        <Dialog>
          <DialogTrigger>Open Settings</DialogTrigger>
          <DialogContent>
            <DialogTitle>Settings</DialogTitle>
            <button hidden type="button">
              Hidden first
            </button>
            <button type="button">First</button>
            <DialogClose>Close</DialogClose>
            <button disabled type="button">
              Disabled
            </button>
            <button style={{ visibility: 'hidden' }} type="button">
              Hidden last
            </button>
          </DialogContent>
        </Dialog>
        <button type="button">After</button>
      </>,
    );
    await open('Settings');
    expect(button('First').element()).toHaveFocus();

    expect(await tabThrough(4)).toEqual(['Close', 'First', 'Close', 'First']);
    expect(await tabThrough(3, true)).toEqual(['Close', 'First', 'Close']);
  });

  // Safari's engine does not stop at a scroll area: there Tab goes past it, but not out of the dialog.
  describe('with a scroll area that has nothing to focus inside', () => {
    const stopsAtScrollAreas = server.browser !== 'webkit';

    it('keeps Tab inside when it comes first', async () => {
      render(
        <Settings>
          <ScrollArea />
        </Settings>,
      );
      await open('Settings');
      expect(button('Close').element()).toHaveFocus();

      expect(await tabThrough(3, true)).toEqual(
        stopsAtScrollAreas ? ['Text', 'Close', 'Text'] : ['Close'],
      );
      expect(await tabThrough(3)).toEqual(
        stopsAtScrollAreas ? ['Close', 'Text', 'Close'] : ['Close'],
      );
    });

    it('keeps Tab inside when it comes last', async () => {
      render(
        <Dialog>
          <DialogTrigger>Open Terms</DialogTrigger>
          <DialogContent>
            <DialogTitle>Terms</DialogTitle>
            <button type="button">First</button>
            <DialogClose>Close</DialogClose>
            <ScrollArea />
          </DialogContent>
        </Dialog>,
      );
      await open('Terms');
      expect(button('First').element()).toHaveFocus();

      expect(await tabThrough(4)).toEqual(
        stopsAtScrollAreas
          ? ['Close', 'Text', 'First', 'Close']
          : ['Close', 'First', 'Close', 'First'],
      );
      (button('First').element() as HTMLElement).focus();
      expect(await tabThrough(3, true)).toEqual(
        stopsAtScrollAreas ? ['Text', 'Close', 'First'] : ['Close', 'First', 'Close'],
      );
    });

    it('goes through two of them in order, in both directions', async () => {
      render(
        <Settings>
          <ScrollArea label="One" />
          <ScrollArea label="Two" />
        </Settings>,
      );
      await open('Settings');

      expect(await tabThrough(3, true)).toEqual(
        stopsAtScrollAreas ? ['Two', 'One', 'Close'] : ['Close'],
      );
      expect(await tabThrough(3)).toEqual(stopsAtScrollAreas ? ['One', 'Two', 'Close'] : ['Close']);
    });

    it('stops at one with tabIndex={0} in every browser, and the arrow keys scroll it', async () => {
      render(
        <Settings>
          <ScrollArea tabIndex={0} />
        </Settings>,
      );
      await open('Settings');
      const area = page.getByRole('region', { name: 'Text' }).element();

      expect(area).toHaveFocus();
      expect(await tabThrough(2)).toEqual(['Close', 'Text']);
      await userEvent.keyboard('{ArrowDown}');
      await vi.waitFor(() => expect(area.scrollTop).toBeGreaterThan(0));
    });

    it('keeps the focus on the dialog when there is nothing else', async () => {
      render(
        <Dialog>
          <DialogTrigger>Open Terms</DialogTrigger>
          <DialogContent aria-label="Terms">
            <ScrollArea />
          </DialogContent>
        </Dialog>,
      );
      const terms = await open('Terms');

      for (const shift of [false, true]) {
        await userEvent.tab({ shift });
        expect(terms.contains(document.activeElement)).toBe(true);
      }
    });
  });

  it('lets Tab go through the parts of a date field at the end', async () => {
    render(
      <Dialog>
        <DialogTrigger>Open Date</DialogTrigger>
        <DialogContent aria-label="Date">
          <DialogClose>Close</DialogClose>
          <input aria-label="Day" type="date" />
        </DialogContent>
      </Dialog>,
    );
    await open('Date');

    // The day, the month and the year: a script only sees the field.
    expect(await tabThrough(3)).toEqual(['Day']);
    expect(await tabThrough(3, true)).toEqual(['Day', 'Close']);
  });

  it.each([['a click', pressAt] as const, ...(HAS_TOUCH ? [['a tap', tapAt] as const] : [])])(
    'closes with %s on its backdrop, which does not reach the page',
    async (_name, press) => {
      const onClick = vi.fn();
      const onPointerDown = vi.fn();

      render(
        <>
          <Settings />
          <button onClick={onClick} onPointerDown={onPointerDown} type="button">
            Delete
          </button>
        </>,
      );
      const point = centerOf(button('Delete').element());
      const settings = await open('Settings');

      await press(point);
      await expectHidden(settings);
      // The click of a tap comes after it, once the page takes presses again.
      await new Promise((resolve) => setTimeout(resolve, 100));
      expect(onPointerDown).not.toHaveBeenCalled();
      expect(onClick).not.toHaveBeenCalled();
      expect(button('Open Settings').element()).toHaveFocus();

      await press(point);
      await vi.waitFor(() => expect(onClick).toHaveBeenCalledOnce());
    },
  );

  it('stays open when a text selection ends on its backdrop', async () => {
    const onOpenChange = vi.fn();

    render(<Settings onOpenChange={onOpenChange} />);
    const settings = await open('Settings');

    await dragMouse(centerOf(page.getByText('Settings', { exact: true }).element()), {
      x: 700,
      y: 550,
    });

    expect(String(getSelection())).not.toBe('');
    expect(onOpenChange).toHaveBeenCalledOnce();
    expect(isShown(settings)).toBe(true);
  });

  it.each([
    ['Escape', () => userEvent.keyboard('{Escape}')],
    ['press outside', () => pressAt({ x: 700, y: 550 })],
  ])(
    'closes one layer per %s: a floating element, its dialog and the one below',
    async (_name, dismiss) => {
      render(
        <Settings>
          <Dialog>
            <DialogTrigger>Open Reset</DialogTrigger>
            <DialogContent>
              <DialogTitle>Reset</DialogTitle>
              <Menu />
            </DialogContent>
          </Dialog>
        </Settings>,
      );
      const settings = await open('Settings');
      const reset = await open('Reset');
      const menu = page.getByTestId('menu').element();

      await button('Open menu').click();
      await vi.waitFor(() => expect(isShown(menu)).toBe(true));

      await dismiss();
      await expectHidden(menu);
      expect(isShown(reset)).toBe(true);

      await dismiss();
      await expectHidden(reset);
      expect(isShown(settings)).toBe(true);
      expect(button('Open Reset').element()).toHaveFocus();

      await dismiss();
      await expectHidden(settings);
      expect(button('Open Settings').element()).toHaveFocus();
    },
  );
});
