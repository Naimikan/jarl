import { render } from '@testing-library/react';
import { type ComponentProps, type ReactNode, useRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, server, userEvent } from 'vitest/browser';

import { centerOf, HAS_TOUCH, pressAt, settle, swipeUp, tapAt } from '@/__tests__/input.test-utils';
import { Dialog, DialogContent, DialogTrigger } from '@/components/dialog';

import { useAnchored } from './useAnchored';
import { useFloating } from './useFloating';

// Dialogs, popovers, selects and calendars of the browser or of another library, which are not on the stack of
// Jarl. Only a real Escape reaches them.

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

const AnchoredPanel = ({ children }: { children?: ReactNode }) => {
  const { getFloatingProps, getTriggerProps } = useAnchored({ openOn: 'click' });

  return (
    <>
      <button type="button" {...getTriggerProps()}>
        Open panel
      </button>
      <div {...getFloatingProps()} data-testid="panel">
        {children}
      </div>
    </>
  );
};

const DialogPanel = ({ children }: { children?: ReactNode }) => (
  <Dialog>
    <DialogTrigger>Open panel</DialogTrigger>
    <DialogContent aria-label="Settings" data-testid="panel">
      {children}
    </DialogContent>
  </Dialog>
);

const LAYERS = [
  ['Dialog', DialogPanel],
  ['useFloating', Panel],
  ['useAnchored', AnchoredPanel],
] as const;

const Select = (props: ComponentProps<'select'>) => (
  <>
    <style>{'select, ::picker(select) { appearance: base-select }'}</style>
    <select aria-label="Color" data-testid="select" {...props}>
      <option>Red</option>
      <option>Blue</option>
    </select>
  </>
);

const DateField = (props: ComponentProps<'input'>) => {
  const ref = useRef<HTMLInputElement>(null);

  return (
    <>
      <input
        aria-label="Date"
        data-testid="date"
        defaultValue="2026-05-04"
        ref={ref}
        type="date"
        {...props}
      />
      <button
        onClick={() => {
          ref.current?.focus();
          ref.current?.showPicker();
        }}
        type="button"
      >
        Open calendar
      </button>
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

  describe('the list of a native select', () => {
    const isListOpen = () => get('select').matches(':open');
    const expectList = (open: boolean) => vi.waitFor(() => expect(isListOpen()).toBe(open));

    const openPanel = async () => {
      await button('Open panel').click();
      await expectOpen('panel');
    };

    const openList = async () => {
      // Safari's engine may not open the list of a select that has not been painted yet.
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      (get('select') as HTMLElement).focus();
      await userEvent.keyboard(' ');
      await expectList(true);
    };

    // The list of a classic select is left out: browsers do not send its Escape to the page. Only Playwright's
    // Firefox does, and with several tests at a time the list may not open there.
    describe.skipIf(!CSS.supports('appearance', 'base-select'))('with `base-select`', () => {
      it.each(LAYERS)('closes before %s on Escape', async (_name, Layer) => {
        render(
          <Layer>
            <Select />
          </Layer>,
        );
        await openPanel();
        await openList();

        await pressEscape();
        await expectList(false);
        expect(isOpen('panel')).toBe(true);

        await pressEscape();
        await expectClosed('panel');
      });

      it.for([
        ['press', pressAt],
        ['tap', tapAt],
      ] as const)(
        'closes alone with a %s outside a modal Dialog',
        async ([name, press], { skip }) => {
          skip(name === 'tap' && !HAS_TOUCH);
          render(
            <DialogPanel>
              <Select />
            </DialogPanel>,
          );
          await openPanel();
          await openList();

          await press({ x: 5, y: 5 });
          await expectList(false);
          expect(isOpen('panel')).toBe(true);
          expect(get('select')).toHaveFocus();

          await press({ x: 5, y: 5 });
          await expectClosed('panel');
        },
      );

      // Safari's engine closes the list with these presses.
      describe.skipIf(server.browser === 'webkit')('after a press that leaves it open', () => {
        const rightClickAt = (coords: { x: number; y: number }) =>
          userEvent.pointer({ coords, keys: '[MouseRight]' });

        it.for([
          ['right click', rightClickAt],
          ['swipe', (point: { x: number; y: number }) => swipeUp(point, 100)],
        ] as const)('follows the arrow keys, with a %s outside', async ([, press]) => {
          render(
            <DialogPanel>
              <Select />
            </DialogPanel>,
          );
          await openPanel();
          await openList();

          await press({ x: 5, y: 200 });
          await settle();
          await userEvent.keyboard('{ArrowDown}{Enter}');
          await expectList(false);
          expect(get('select')).toHaveValue('Blue');
          expect(isOpen('panel')).toBe(true);
        });

        it.each(LAYERS)('closes before %s, without the focus', async (_name, Layer) => {
          render(
            <Layer>
              <p style={{ marginBlockEnd: 100 }}>Some text</p>
              <Select />
            </Layer>,
          );
          await openPanel();
          await openList();
          await rightClickAt(centerOf(page.getByText('Some text').element()));
          await settle();
          expect(isListOpen()).toBe(true);
          expect(get('select')).not.toContainElement(document.activeElement as HTMLElement);

          await pressEscape();
          await expectList(false);
          expect(isOpen('panel')).toBe(true);

          await pressEscape();
          await expectClosed('panel');
        });
      });

      it('closes after a Dialog that opens over it', async () => {
        const app = (open: boolean) => (
          <>
            <Select />
            <Dialog onOpenChange={onOpenChange} open={open}>
              <DialogContent aria-label="Session" data-testid="panel">
                <button type="button">Stay</button>
              </DialogContent>
            </Dialog>
          </>
        );
        const onOpenChange = vi.fn();
        const { rerender } = render(app(false));

        await openList();
        rerender(app(true));
        await expectOpen('panel');

        await pressEscape();
        expect(onOpenChange).toHaveBeenCalledOnce();
      });

      it('closes alone when Tab goes around, in the slot of a web component', async () => {
        const addSlot = (host: HTMLElement | null) => {
          if (host && !host.shadowRoot) {
            host.attachShadow({ mode: 'open' }).innerHTML = '<slot name="control"></slot>';
          }
        };

        render(
          <DialogPanel>
            <button type="button">Other</button>
            <div data-testid="popover" popover="auto">
              <div ref={addSlot}>
                <Select slot="control" />
              </div>
            </div>
          </DialogPanel>,
        );
        await openPanel();
        (get('popover') as HTMLElement).showPopover();
        await openList();

        await userEvent.tab();
        await expectList(false);
        expect(button('Other').element()).toHaveFocus();
        expect(isOpen('popover')).toBe(true);
      });

      it.each([
        ['Tab', false],
        ['Shift+Tab', true],
      ])('closes when %s goes around a modal Dialog', async (_name, shift) => {
        render(
          <DialogPanel>
            {shift || <button type="button">Other</button>}
            <Select />
            {shift && <button type="button">Other</button>}
          </DialogPanel>,
        );
        await openPanel();
        await openList();

        await userEvent.tab({ shift });
        await expectList(false);
        expect(button('Other').element()).toHaveFocus();
        expect(isOpen('panel')).toBe(true);
      });
    });
  });

  // Chrome and Firefox do not send the page the Escape that closes their calendar. Playwright does in Firefox:
  // it gives the key to the page, not to the browser.
  describe.runIf(server.browser === 'webkit')('the calendar of a native date field', () => {
    const expectCalendar = (open: boolean) =>
      vi.waitFor(() => expect(get('date').matches(':open')).toBe(open));

    const openCalendar = async () => {
      await button('Open panel').click();
      await expectOpen('panel');
      await button('Open calendar').click();
      await expectCalendar(true);
    };

    it.each(LAYERS)('closes before %s on Escape', async (_name, Layer) => {
      const onBlur = vi.fn();
      const onChange = vi.fn();

      render(
        <Layer>
          <DateField onBlur={onBlur} onChange={onChange} />
        </Layer>,
      );
      await openCalendar();
      // The press on the button took the focus from the field, which a Dialog focuses when it opens.
      onBlur.mockClear();

      await pressEscape();
      await expectCalendar(false);
      expect(isOpen('panel')).toBe(true);
      expect(get('date')).toHaveFocus();
      expect(get('date')).toHaveValue('2026-05-04');
      expect(onBlur).not.toHaveBeenCalled();
      expect(onChange).not.toHaveBeenCalled();

      await pressEscape();
      await expectClosed('panel');
    });

    it.each(['flex', 'block'])('closes in a field with `display: %s`', async (display) => {
      const addStyle = (field: HTMLElement | null) =>
        field?.style.setProperty('display', display, 'important');

      render(
        <DialogPanel>
          <div ref={(node) => addStyle(node?.querySelector('input') ?? null)}>
            <DateField style={{ transition: 'all 200ms allow-discrete' }} />
          </div>
        </DialogPanel>,
      );
      await openCalendar();
      const style = get('date').getAttribute('style');

      await pressEscape();
      await expectCalendar(false);
      expect(isOpen('panel')).toBe(true);
      expect(get('date')).toHaveAttribute('style', style);
      expect(getComputedStyle(get('date')).display).toBe(display);
    });

    it.each(['inline-block', 'block'])(
      'closes without moving the scroll nor starting the animations again, in a field with `display: %s`',
      async (display) => {
        const onAnimationStart = vi.fn();

        render(
          <DialogPanel>
            <style>{'@keyframes appear { from { opacity: 0 } }'}</style>
            <div
              data-testid="scroller"
              style={{ height: 100, overflow: 'auto', whiteSpace: 'nowrap', width: 200 }}
            >
              <div style={{ height: 600 }} />
              <span style={{ display: 'inline-block', width: 400 }}>Dates</span>
              <DateField
                onAnimationStart={onAnimationStart}
                style={{ animation: 'appear 1ms', display, height: 60 }}
              />
            </div>
          </DialogPanel>,
        );
        await openCalendar();
        const scroller = get('scroller');

        scroller.scrollTo(scroller.scrollWidth, scroller.scrollHeight);
        await settle();
        const { scrollLeft, scrollTop } = scroller;

        expect(scrollLeft).toBeGreaterThan(0);
        expect(scrollTop).toBeGreaterThan(0);

        onAnimationStart.mockClear();
        await pressEscape();
        await expectCalendar(false);
        await settle();
        expect([scroller.scrollLeft, scroller.scrollTop]).toEqual([scrollLeft, scrollTop]);
        expect(onAnimationStart).not.toHaveBeenCalled();
      },
    );
  });
});
