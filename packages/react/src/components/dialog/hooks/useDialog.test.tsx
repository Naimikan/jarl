import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { type MouseEvent, type ReactNode, type RefObject, useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { finishClosing, stubPopoverApi } from '@/utilities/floating/hooks/popover.test-utils';
import { useFloating } from '@/utilities/floating/hooks/useFloating';

import { useDialog } from './useDialog';
import type { UseDialogProps } from '../types/Dialog.types';

stubPopoverApi();

afterEach(() => {
  vi.restoreAllMocks();
});

type DialogProps = UseDialogProps & {
  ariaLabel?: string;
  children?: ReactNode;
  label?: string;
  noTitle?: boolean;
  withDescription?: boolean;
};

const Dialog = ({
  ariaLabel,
  children,
  label = 'Settings',
  noTitle = false,
  withDescription = false,
  ...options
}: DialogProps) => {
  const { getCloseProps, getDescriptionProps, getDialogProps, getTitleProps, getTriggerProps } =
    useDialog(options);

  return (
    <>
      <button type="button" {...getTriggerProps()}>
        Open {label}
      </button>
      <div data-testid={label} {...getDialogProps({ 'aria-label': ariaLabel })}>
        {noTitle ? null : <h2 {...getTitleProps()}>{label}</h2>}
        {withDescription ? <p {...getDescriptionProps()}>About {label}</p> : null}
        <button type="button">First in {label}</button>
        {children}
        <button type="button" {...getCloseProps()}>
          Close {label}
        </button>
      </div>
    </>
  );
};

// A radio group is one Tab stop: here it is the last one in the dialog.
const RadioDialog = () => {
  const { getDialogProps, getTitleProps } = useDialog({ defaultOpen: true });

  return (
    <div {...getDialogProps()}>
      <h2 {...getTitleProps()}>Size</h2>
      <button type="button">Reset</button>
      <input aria-label="Small" name="size" type="radio" />
      <input aria-label="Medium" defaultChecked name="size" type="radio" />
      <input aria-label="Large" name="size" type="radio" />
    </div>
  );
};

const open = (label = 'Settings') => fireEvent.click(screen.getByText(`Open ${label}`));

const dialog = (label = 'Settings') => screen.getByTestId(label);

// The warnings wait for the parts to mount.
const nextTask = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 5)));

const nextFrame = () =>
  act(async () => {
    await new Promise(requestAnimationFrame);
  });

const Cancelling = () => {
  const { getDialogProps, getTitleProps, getTriggerProps } = useDialog();

  return (
    <>
      <button
        type="button"
        {...getTriggerProps({
          onClick: (event: MouseEvent<HTMLElement>) => event.preventDefault(),
        })}
      >
        Open
      </button>
      <div data-testid="dialog" {...getDialogProps()}>
        <h2 {...getTitleProps()}>Title</h2>
      </div>
    </>
  );
};

const Sibling = () => {
  const outer = useDialog({ defaultOpen: true });
  const inner = useDialog();

  return (
    <>
      <div data-testid="outer" {...outer.getDialogProps({ 'aria-label': 'Outer' })}>
        <button type="button" {...inner.getTriggerProps()}>
          Open inner
        </button>
      </div>
      <div data-testid="inner" {...inner.getDialogProps({ 'aria-label': 'Inner' })}>
        <button type="button">In inner</button>
      </div>
    </>
  );
};

const WithRefs = () => {
  const confirm = useRef<HTMLButtonElement>(null);
  const after = useRef<HTMLButtonElement>(null);

  return (
    <>
      <button ref={after} type="button">
        After
      </button>
      <Dialog initialFocus={confirm} restoreFocus={after as RefObject<HTMLElement | null>}>
        <button ref={confirm} type="button">
          Confirm
        </button>
      </Dialog>
    </>
  );
};

const Menu = () => {
  const { getFloatingProps, getTriggerProps, open: menuOpen, setOpen } = useFloating();

  return (
    <>
      <button type="button" {...getTriggerProps({ onClick: () => setOpen(!menuOpen) })}>
        Menu
      </button>
      <div data-testid="menu" {...getFloatingProps()}>
        <button type="button">Item</button>
      </div>
    </>
  );
};

describe('useDialog', () => {
  it('renders a closed dialog with its role', () => {
    render(<Dialog />);

    expect(dialog().getAttribute('role')).toBe('dialog');
    expect(dialog().dataset.state).toBe('closed');
    expect(dialog().getAttribute('popover')).toBe('manual');
  });

  it('opens from the trigger, which describes the dialog it controls', () => {
    render(<Dialog />);

    const trigger = screen.getByText('Open Settings');

    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('aria-controls')).toBe(dialog().id);

    open();

    expect(dialog().dataset.state).toBe('open');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
  });

  it('is labelled by its title and described by its description, only while they exist', () => {
    const { rerender } = render(<Dialog withDescription />);

    expect(dialog().getAttribute('aria-labelledby')).toBe(
      screen.getByRole('heading', { hidden: true }).id,
    );
    expect(dialog().getAttribute('aria-describedby')).toBe(screen.getByText('About Settings').id);

    rerender(<Dialog ariaLabel="Settings" noTitle />);

    expect(dialog().hasAttribute('aria-labelledby')).toBe(false);
    expect(dialog().hasAttribute('aria-describedby')).toBe(false);
  });

  it('is modal by default: aria-modal, the page inert and the scroll locked', async () => {
    render(
      <>
        <main>Page</main>
        <Dialog />
      </>,
    );

    open();

    expect(dialog().getAttribute('aria-modal')).toBe('true');
    expect(dialog().hasAttribute('data-modal')).toBe(true);
    expect(screen.getByText('Page').inert).toBe(true);
    expect(screen.getByText('Open Settings').inert).toBe(true);
    expect(dialog().inert).toBe(false);
    expect(document.documentElement.style.overflow).toBe('hidden');

    fireEvent.click(screen.getByText('Close Settings'));

    expect(screen.getByText('Page').inert).toBe(false);
    await waitFor(() => expect(document.documentElement.style.overflow).toBe(''));
  });

  it('leaves the page usable when it is not modal', () => {
    render(
      <>
        <main>Page</main>
        <Dialog modal={false} />
      </>,
    );

    open();

    expect(dialog().hasAttribute('aria-modal')).toBe(false);
    expect(dialog().hasAttribute('data-modal')).toBe(false);
    expect(screen.getByText('Page').inert).toBe(false);
    expect(document.documentElement.style.overflow).toBe('');
  });

  it('toggles from the trigger when it is not modal', async () => {
    render(<Dialog modal={false} />);

    open();
    open();

    expect(dialog().dataset.state).toBe('closed');

    await finishClosing();
  });

  it('makes the page inert when it starts open, in StrictMode too', () => {
    render(
      <>
        <main>Page</main>
        <Dialog defaultOpen />
      </>,
    );

    expect(screen.getByText('Page').inert).toBe(true);
    expect(dialog().inert).toBe(false);
  });

  it('keeps live regions next to the app active', () => {
    render(
      <>
        <main>Page</main>
        <div aria-live="polite">Polite</div>
        <div role="status">Status</div>
        <Dialog />
      </>,
    );

    open();

    expect(screen.getByText('Page').inert).toBe(true);
    expect(screen.getByText('Polite').inert).toBe(false);
    expect(screen.getByText('Status').inert).toBe(false);
  });

  it('makes the rest of a shadow root inert, and the page around its host', () => {
    const outside = document.createElement('main');
    const host = document.createElement('div');
    const shadow = host.attachShadow({ mode: 'open' });
    const inShadow = document.createElement('p');
    const container = document.createElement('div');

    outside.textContent = 'Outside';
    inShadow.textContent = 'In shadow';
    shadow.append(inShadow, container);
    document.body.append(outside, host);

    render(<Dialog />, { container });
    fireEvent.click(container.querySelector('button') as HTMLElement);

    expect(inShadow.inert).toBe(true);
    expect(outside.inert).toBe(true);
    expect(container.inert).toBe(false);

    outside.remove();
    host.remove();
  });

  it('keeps a page element the consumer made inert as it was', async () => {
    render(
      <>
        <main inert>Page</main>
        <Dialog />
      </>,
    );

    open();
    fireEvent.click(screen.getByText('Close Settings'));

    expect(screen.getByText('Page').inert).toBe(true);

    await finishClosing();
  });

  it('closes with its close button, with the reason', async () => {
    const onOpenChange = vi.fn();

    render(<Dialog onOpenChange={onOpenChange} />);

    open();
    fireEvent.click(screen.getByText('Close Settings'));

    expect(dialog().dataset.state).toBe('closed');
    expect(onOpenChange).toHaveBeenNthCalledWith(
      1,
      true,
      expect.objectContaining({ reason: 'trigger-press' }),
    );
    expect(onOpenChange).toHaveBeenNthCalledWith(
      2,
      false,
      expect.objectContaining({ reason: 'close-press' }),
    );

    await finishClosing();
  });

  it('runs the consumer handlers first and lets them cancel', () => {
    render(<Cancelling />);

    fireEvent.click(screen.getByText('Open'));

    expect(screen.getByTestId('dialog').dataset.state).toBe('closed');
  });

  it('counts a press that closeOnOutsidePress turns down as inside', async () => {
    render(
      <>
        <main>Page</main>
        <Dialog
          closeOnOutsidePress={(event) => !(event.target as Element).closest('.portal')}
          defaultOpen
          modal={false}
        />
      </>,
    );

    // Another library's content, mounted at the end of the body after the dialog opened.
    const portal = document.createElement('div');

    portal.className = 'portal';
    document.body.append(portal);

    fireEvent.pointerDown(portal, { pointerType: 'mouse' });
    fireEvent.pointerUp(portal, { pointerType: 'mouse' });

    expect(dialog().dataset.state).toBe('open');

    fireEvent.pointerDown(screen.getByText('Page'), { pointerType: 'mouse' });
    fireEvent.pointerUp(screen.getByText('Page'), { pointerType: 'mouse' });

    expect(dialog().dataset.state).toBe('closed');

    portal.remove();

    await finishClosing();
  });

  it('stays open when the controlled open state does not change', () => {
    const onOpenChange = vi.fn();

    render(
      <>
        <main>Page</main>
        <Dialog onOpenChange={onOpenChange} open />
      </>,
    );

    fireEvent.pointerDown(screen.getByText('Page'), { pointerType: 'mouse' });
    fireEvent.pointerUp(screen.getByText('Page'), { pointerType: 'mouse' });

    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'outside-press' }),
    );
    expect(dialog().dataset.state).toBe('open');
    expect(screen.getByText('Page').inert).toBe(true);
  });

  it('closes on Escape and on a press outside', async () => {
    render(
      <>
        <main>Page</main>
        <Dialog />
      </>,
    );

    open();
    fireEvent.keyDown(screen.getByText('First in Settings'), { key: 'Escape' });

    expect(dialog().dataset.state).toBe('closed');

    open();
    fireEvent.pointerDown(screen.getByText('Page'), { pointerType: 'mouse' });
    fireEvent.pointerUp(screen.getByText('Page'), { pointerType: 'mouse' });

    expect(dialog().dataset.state).toBe('closed');

    await finishClosing();
  });

  it('keeps the click that follows a tap closing it from reaching the page', async () => {
    const onPageClick = vi.fn();

    render(
      <>
        <button onClick={onPageClick} type="button">
          Page
        </button>
        <Dialog />
      </>,
    );
    const page = screen.getByText('Page');

    open();
    // On touch, `click` comes after `pointerup`, once the page is no longer inert.
    fireEvent.pointerDown(page, { pointerType: 'touch' });
    fireEvent.pointerUp(page, { pointerType: 'touch' });
    fireEvent.click(page, { detail: 1 });

    expect(dialog().dataset.state).toBe('closed');
    expect(onPageClick).not.toHaveBeenCalled();

    fireEvent.pointerDown(page, { pointerType: 'touch' });
    fireEvent.pointerUp(page, { pointerType: 'touch' });
    fireEvent.click(page, { detail: 1 });

    expect(onPageClick).toHaveBeenCalledTimes(1);

    await finishClosing();
  });

  it('keeps the click when the press closes nothing modal, or the dialog stays open', () => {
    const onPageClick = vi.fn();
    const tap = (target: Element) => {
      fireEvent.pointerDown(target, { pointerType: 'touch' });
      fireEvent.pointerUp(target, { pointerType: 'touch' });
      fireEvent.click(target, { detail: 1 });
    };

    const { rerender } = render(
      <>
        <button onClick={onPageClick} type="button">
          Page
        </button>
        <Dialog modal={false} />
      </>,
    );
    const page = screen.getByText('Page');

    open();
    tap(page);

    expect(dialog().dataset.state).toBe('closed');
    expect(onPageClick).toHaveBeenCalledTimes(1);

    rerender(
      <>
        <button onClick={onPageClick} type="button">
          Page
        </button>
        <Dialog onOpenChange={() => undefined} open />
      </>,
    );
    tap(page);

    expect(dialog().dataset.state).toBe('open');
    expect(onPageClick).toHaveBeenCalledTimes(2);
  });

  it('does not close on a press with another button than the main one', () => {
    render(
      <>
        <main>Page</main>
        <Dialog />
      </>,
    );

    open();
    fireEvent.pointerDown(screen.getByText('Page'), { button: 2, pointerType: 'mouse' });
    fireEvent.pointerUp(screen.getByText('Page'), { button: 2, pointerType: 'mouse' });

    expect(dialog().dataset.state).toBe('open');
  });

  it('keeps the click of a tap closing a nested dialog from reaching the dialog below', async () => {
    const onOuterClick = vi.fn();

    render(
      <Dialog label="Outer">
        <button onClick={onOuterClick} type="button">
          In Outer
        </button>
        <Dialog label="Inner" />
      </Dialog>,
    );
    const below = screen.getByText('In Outer');

    open('Outer');
    open('Inner');
    fireEvent.pointerDown(below, { pointerType: 'touch' });
    fireEvent.pointerUp(below, { pointerType: 'touch' });
    fireEvent.click(below, { detail: 1 });

    expect(dialog('Inner').dataset.state).toBe('closed');
    expect(dialog('Outer').dataset.state).toBe('open');
    expect(onOuterClick).not.toHaveBeenCalled();

    await finishClosing();
  });

  it('lets a keyboard click through after a press closes it', async () => {
    const onPageClick = vi.fn();

    render(
      <>
        <button onClick={onPageClick} type="button">
          Page
        </button>
        <Dialog />
      </>,
    );
    const page = screen.getByText('Page');

    open();
    fireEvent.pointerDown(page, { pointerType: 'mouse' });
    fireEvent.pointerUp(page, { pointerType: 'mouse' });
    // No click followed the press: a click from the keyboard has `detail` 0.
    fireEvent.click(page, { detail: 0 });

    expect(onPageClick).toHaveBeenCalledTimes(1);

    await finishClosing();
  });

  it('closes on a press on its backdrop, but not on a press inside its box', async () => {
    render(<Dialog />);

    open();

    vi.spyOn(dialog(), 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ height: 100, width: 100, x: 100, y: 100 }),
    );

    fireEvent.pointerDown(dialog(), { clientX: 150, clientY: 150, pointerType: 'mouse' });
    fireEvent.pointerUp(dialog(), { clientX: 150, clientY: 150, pointerType: 'mouse' });

    expect(dialog().dataset.state).toBe('open');

    fireEvent.pointerDown(dialog(), { clientX: 20, clientY: 20, pointerType: 'mouse' });
    fireEvent.pointerUp(dialog(), { clientX: 20, clientY: 20, pointerType: 'mouse' });

    expect(dialog().dataset.state).toBe('closed');

    await finishClosing();
  });

  it('as an alert dialog, is modal and does not close on a press outside', async () => {
    render(
      <>
        <main>Page</main>
        <Dialog modal={false} role="alertdialog" />
      </>,
    );

    open();

    expect(dialog().getAttribute('role')).toBe('alertdialog');
    expect(dialog().getAttribute('aria-modal')).toBe('true');

    fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
    fireEvent.pointerUp(document.body, { pointerType: 'mouse' });

    expect(dialog().dataset.state).toBe('open');

    fireEvent.keyDown(screen.getByText('First in Settings'), { key: 'Escape' });

    expect(dialog().dataset.state).toBe('closed');

    await finishClosing();
  });

  it('closes nested dialogs one at a time, keeping only the top one active', async () => {
    render(
      <>
        <main>Page</main>
        <Dialog label="Outer">
          <Dialog label="Inner" />
        </Dialog>
      </>,
    );

    open('Outer');
    open('Inner');

    expect(screen.getByText('First in Outer').inert).toBe(true);
    expect(dialog('Inner').inert).toBe(false);

    fireEvent.keyDown(screen.getByText('First in Inner'), { key: 'Escape' });

    expect(dialog('Inner').dataset.state).toBe('closed');
    expect(dialog('Outer').dataset.state).toBe('open');
    expect(screen.getByText('First in Outer').inert).toBe(false);
    expect(screen.getByText('Page').inert).toBe(true);

    await finishClosing();
  });

  it('closes nested dialogs one press outside at a time', async () => {
    render(
      <Dialog label="Outer">
        <Dialog label="Inner" />
      </Dialog>,
    );

    open('Outer');
    open('Inner');
    fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
    fireEvent.pointerUp(document.body, { pointerType: 'mouse' });

    expect(dialog('Inner').dataset.state).toBe('closed');
    expect(dialog('Outer').dataset.state).toBe('open');

    await finishClosing();
  });

  it('closes nested dialogs that are not modal with one press outside both', async () => {
    render(
      <Dialog label="Outer" modal={false}>
        <Dialog label="Inner" modal={false} />
      </Dialog>,
    );

    open('Outer');
    open('Inner');
    fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
    fireEvent.pointerUp(document.body, { pointerType: 'mouse' });

    expect(dialog('Inner').dataset.state).toBe('closed');
    expect(dialog('Outer').dataset.state).toBe('closed');

    await finishClosing();
  });

  it('keeps a dialog opened from another one active when it is not inside it in the DOM', () => {
    render(<Sibling />);

    fireEvent.click(screen.getByText('Open inner'));

    expect(screen.getByTestId('inner').inert).toBe(false);
    expect(screen.getByTestId('outer').inert).toBe(true);
  });

  it('moves focus to the first control when it opens, and back to the trigger when it closes', async () => {
    render(<Dialog />);

    screen.getByText('Open Settings').focus();
    open();
    await nextFrame();

    expect(document.activeElement).toBe(screen.getByText('First in Settings'));

    fireEvent.click(screen.getByText('Close Settings'));

    expect(document.activeElement).toBe(screen.getByText('Open Settings'));

    await finishClosing();
  });

  it('moves focus to the given element on opening and on closing', async () => {
    render(<WithRefs />);

    open();
    await nextFrame();

    expect(document.activeElement).toBe(screen.getByText('Confirm'));

    fireEvent.click(screen.getByText('Close Settings'));

    expect(document.activeElement).toBe(screen.getByText('After'));

    await finishClosing();
  });

  it('cancels a press outside a modal dialog and gives focus back to the trigger', async () => {
    render(<Dialog />);

    screen.getByText('Open Settings').focus();
    open();
    await nextFrame();

    const press = fireEvent.pointerDown(document.body, { pointerType: 'mouse' });

    fireEvent.pointerUp(document.body, { pointerType: 'mouse' });

    expect(press).toBe(false);
    expect(document.activeElement).toBe(screen.getByText('Open Settings'));

    await finishClosing();
  });

  it('gives focus back to the trigger when the restoreFocus element is gone', async () => {
    const gone = { current: document.createElement('button') };

    render(<Dialog restoreFocus={gone} />);

    screen.getByText('Open Settings').focus();
    open();
    await nextFrame();
    fireEvent.click(screen.getByText('Close Settings'));

    expect(document.activeElement).toBe(screen.getByText('Open Settings'));

    await finishClosing();
  });

  it('keeps Tab inside a modal dialog', async () => {
    render(<Dialog />);

    open();
    await nextFrame();

    const first = screen.getByText('First in Settings');
    const last = screen.getByText('Close Settings');

    last.focus();
    fireEvent.keyDown(last, { key: 'Tab' });

    expect(document.activeElement).toBe(first);

    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true });

    expect(document.activeElement).toBe(last);
  });

  it('wraps Tab from the checked radio of a group at the end, its only Tab stop', () => {
    render(<RadioDialog />);

    const medium = screen.getByLabelText('Medium');

    medium.focus();
    fireEvent.keyDown(medium, { key: 'Tab' });

    expect(document.activeElement).toBe(screen.getByText('Reset'));

    fireEvent.keyDown(screen.getByText('Reset'), { key: 'Tab', shiftKey: true });

    expect(document.activeElement).toBe(medium);
  });

  it('does not keep Tab inside a dialog that is not modal', async () => {
    render(<Dialog modal={false} />);

    open();
    await nextFrame();

    const last = screen.getByText('Close Settings');

    last.focus();

    const event = fireEvent.keyDown(last, { key: 'Tab' });

    expect(event).toBe(true);
  });

  it('is on the stack useFloating shares: a floating element inside closes first', async () => {
    render(
      <Dialog>
        <Menu />
      </Dialog>,
    );

    open();
    fireEvent.click(screen.getByText('Menu'));
    fireEvent.keyDown(screen.getByText('Item'), { key: 'Escape' });

    expect(screen.getByTestId('menu').dataset.state).toBe('closed');
    expect(dialog().dataset.state).toBe('open');

    await finishClosing();
  });

  it('closes a floating element inside before the dialog on a press outside both', async () => {
    render(
      <Dialog>
        <Menu />
      </Dialog>,
    );

    open();
    fireEvent.click(screen.getByText('Menu'));
    fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
    fireEvent.pointerUp(document.body, { pointerType: 'mouse' });

    expect(screen.getByTestId('menu').dataset.state).toBe('closed');
    expect(dialog().dataset.state).toBe('open');

    await finishClosing();
  });

  it('warns in development when the dialog has no accessible name', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    render(<Dialog noTitle />);

    open();

    await waitFor(() =>
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('accessible name')),
    );
  });

  it('warns in development when an alert dialog has no description', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    render(
      <>
        <Dialog label="Bare" role="alertdialog" />
        <Dialog label="Described" role="alertdialog" withDescription />
      </>,
    );

    open('Described');
    await nextTask();

    expect(warn).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText('Close Described'));
    open('Bare');

    await waitFor(() => expect(warn).toHaveBeenCalledWith(expect.stringContaining('description')));
  });

  it('does not warn when the dialog has a title or an aria-label', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    render(
      <>
        <Dialog label="Titled" />
        <Dialog ariaLabel="Labelled" label="Labelled" noTitle />
      </>,
    );

    open('Titled');
    await nextTask();
    fireEvent.click(screen.getByText('Close Titled'));
    open('Labelled');
    await nextTask();

    expect(warn).not.toHaveBeenCalled();
  });
});
