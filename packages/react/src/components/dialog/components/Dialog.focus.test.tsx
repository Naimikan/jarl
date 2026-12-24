import { act, fireEvent, render, screen } from '@testing-library/react';
import { createElement, createRef, type ReactNode, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { stubPopoverApi } from '@/utilities/floating/hooks/popover.test-utils';
import { useAnchored } from '@/utilities/floating/hooks/useAnchored';
import { useFloating } from '@/utilities/floating/hooks/useFloating';

import { useDialog } from '../hooks/useDialog';
import { Dialog } from './Dialog';
import { DialogClose } from './DialogClose';
import { DialogContent } from './DialogContent';
import { DialogTitle } from './DialogTitle';
import { DialogTrigger } from './DialogTrigger';
import type { DialogProps } from '../types/Dialog.types';

stubPopoverApi();

afterEach(() => {
  vi.restoreAllMocks();
});

const Settings = ({ children, ...props }: DialogProps) => (
  <Dialog {...props}>
    <DialogContent aria-label="Settings" data-testid="settings">
      {children}
      <DialogClose>Close settings</DialogClose>
    </DialogContent>
  </Dialog>
);

// The whole dialog is rendered only while it is open.
const MountedOpen = (props: DialogProps) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button onClick={() => setOpen(true)} type="button">
        Open
      </button>
      {open ? <Settings {...props} onOpenChange={setOpen} open /> : null}
    </>
  );
};

const FocusedByEffect = () => {
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => ref.current?.focus(), []);

  return <input aria-label="Search" ref={ref} />;
};

// The content moves the focus itself, and the dialog has no trigger.
const WithEffect = () => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button onClick={() => setOpen(true)} type="button">
        Open
      </button>
      <Settings onOpenChange={setOpen} open={open}>
        {open ? <FocusedByEffect /> : null}
      </Settings>
    </>
  );
};

// The title is mounted when the dialog opens.
const LateTitle = () => {
  const [open, setOpen] = useState(false);

  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogTrigger>Open</DialogTrigger>
      <DialogContent>{open ? <DialogTitle>Settings</DialogTitle> : null}</DialogContent>
    </Dialog>
  );
};

// A second dialog inside the first one for React, but not in the DOM.
const ThroughPortal = () => {
  const [open, setOpen] = useState(false);

  return (
    <Settings defaultOpen>
      <button onClick={() => setOpen(true)} type="button">
        Open
      </button>
      {createPortal(
        <Dialog onOpenChange={setOpen} open={open}>
          <DialogContent aria-label="Reset">
            <button type="button">One</button>
            <button type="button">Two</button>
            <button type="button">Three</button>
          </DialogContent>
        </Dialog>,
        document.body,
      )}
    </Settings>
  );
};

// The state of the inner dialog is outside the content of the outer one, which leaves the document.
const CloseAll = ({ onInnerChange }: { onInnerChange: DialogProps['onOpenChange'] }) => {
  const outer = useDialog();
  const inner = useDialog({ onOpenChange: onInnerChange });

  return (
    <>
      <button {...outer.getTriggerProps()} type="button">
        Open
      </button>
      {outer.open ? (
        <div {...outer.getDialogProps({ 'aria-label': 'Outer' })}>
          <button onClick={() => inner.setOpen(true)} type="button">
            Open inner
          </button>
          <div {...inner.getDialogProps({ 'aria-label': 'Inner' })} data-testid="inner">
            <button onClick={() => outer.setOpen(false)} type="button">
              Close all
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
};

const field = (name = 'test-shadow', html = '<input />') => {
  if (!customElements.get(name)) {
    customElements.define(
      name,
      class extends HTMLElement {
        connectedCallback() {
          this.attachShadow({ mode: 'open' }).innerHTML = html;
        }
      },
    );
  }

  return createElement(name, { 'data-testid': 'field' });
};

const openWith = async (name = 'Open') => {
  const button = screen.getByText(name);

  act(() => button.focus());
  await act(async () => fireEvent.click(button));

  return button;
};

/** Whether the browser is left to move the focus. */
const pressTab = (from: Element, shiftKey = false) =>
  fireEvent.keyDown(from, { key: 'Tab', shiftKey });

const renderOpen = (children: ReactNode) => render(<Settings defaultOpen>{children}</Settings>);

describe('Dialog focus', () => {
  it('moves into a dialog mounted open with `open`, and back when it unmounts', async () => {
    const onOpened = vi.fn();

    render(<MountedOpen onOpened={onOpened} />);

    const button = await openWith();

    expect(document.activeElement).toBe(screen.getByText('Close settings'));

    await vi.waitFor(() => expect(onOpened).toHaveBeenCalledTimes(1));
    await act(async () => fireEvent.click(screen.getByText('Close settings')));

    expect(screen.queryByTestId('settings')).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it('stays where it is when a dialog unmounts with restoreFocus={false}', async () => {
    render(<MountedOpen restoreFocus={false} />);

    await openWith();
    await act(async () => fireEvent.click(screen.getByText('Close settings')));

    expect(document.activeElement).toBe(document.body);
  });

  it('does not move into a dialog that starts open with `defaultOpen`', async () => {
    await act(async () => renderOpen(null));

    expect(document.activeElement).toBe(document.body);
  });

  it('goes back to what opened it when an effect of the content moved it inside', async () => {
    render(<WithEffect />);

    const button = await openWith();

    await act(async () => fireEvent.keyDown(document.body, { key: 'Escape' }));

    expect(document.activeElement).toBe(button);
  });

  it('does not ask for a name when the title mounts as the dialog opens', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    render(<LateTitle />);
    await openWith();
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)));

    expect(warn).not.toHaveBeenCalled();
  });
});

// Rendered only while it is shown, and it never takes the focus.
const Notice = () => <div {...useFloating({ open: true }).getFloatingProps()}>Saved</div>;

const WithNotice = () => {
  const [shown, setShown] = useState(false);

  return (
    <button onClick={() => setShown(!shown)} type="button">
      Open{shown ? <Notice /> : null}
    </button>
  );
};

// A dialog in a panel, whose trigger is disabled once confirmed.
const Panel = () => {
  const [busy, setBusy] = useState(false);
  const panel = useAnchored({ initialFocus: 'first', openOn: 'click' });

  return (
    <>
      <button type="button" {...panel.getTriggerProps()}>
        Open
      </button>
      <div {...panel.getFloatingProps()} data-testid="panel">
        <Dialog>
          <DialogTrigger disabled={busy}>Delete</DialogTrigger>
          <DialogContent aria-label="Delete">
            <DialogClose onClick={() => setBusy(true)}>Confirm</DialogClose>
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
};

describe('a floating element that closes', () => {
  it('does not take the focus as it unmounts when it never had it', async () => {
    render(<WithNotice />);

    const button = await openWith();

    act(() => button.blur());
    await act(async () => fireEvent.click(button));

    expect(screen.queryByText('Saved')).toBeNull();
    expect(document.activeElement).toBe(document.body);
  });

  it('leaves the focus where the element in `restoreFocus` sends it', async () => {
    const target = createRef<HTMLFieldSetElement>();
    const field = createRef<HTMLInputElement>();

    render(
      <>
        <fieldset onFocus={() => field.current?.focus()} ref={target} tabIndex={-1}>
          <input aria-label="Name" ref={field} />
        </fieldset>
        <Dialog restoreFocus={target}>
          <DialogTrigger>Open</DialogTrigger>
          <DialogContent aria-label="Settings">
            <DialogClose>Close settings</DialogClose>
          </DialogContent>
        </Dialog>
      </>,
    );

    await openWith();
    await act(async () => fireEvent.click(screen.getByText('Close settings')));

    expect(document.activeElement).toBe(field.current);
  });

  it('gives the focus to the panel around it when its opener is disabled', async () => {
    render(<Panel />);
    await openWith();
    await openWith('Delete');
    await act(async () => fireEvent.click(screen.getByText('Confirm')));

    expect(document.activeElement).toBe(screen.getByTestId('panel'));
  });

  it('starts on the checked radio of a group, as Tab does', async () => {
    render(
      <Dialog>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent aria-label="Size">
          <input aria-label="Small" name="size" type="radio" />
          <input aria-label="Large" defaultChecked name="size" type="radio" />
        </DialogContent>
      </Dialog>,
    );
    await openWith();

    expect(document.activeElement).toBe(screen.getByLabelText('Large'));
  });
});

describe('Tab in a modal dialog', () => {
  it('leaves the keys of a dialog in a portal to that dialog', async () => {
    render(<ThroughPortal />);
    await openWith();

    const two = screen.getByText('Two');

    act(() => two.focus());

    expect(pressTab(two)).toBe(true);
    expect(document.activeElement).toBe(two);
  });

  it('reaches a control inside a web component at the end', () => {
    render(
      <Dialog defaultOpen>
        <DialogContent aria-label="Settings">
          <button type="button">First</button>
          {field()}
        </DialogContent>
      </Dialog>,
    );

    const first = screen.getByText('First');
    const input = screen.getByTestId('field').shadowRoot?.querySelector('input') as HTMLElement;

    act(() => first.focus());

    expect(pressTab(first)).toBe(true);
    expect(pressTab(first, true)).toBe(false);
    expect(screen.getByTestId('field').shadowRoot?.activeElement).toBe(input);

    // happy-dom does not take the event out of the shadow root.
    expect(pressTab(screen.getByTestId('field'))).toBe(false);
    expect(document.activeElement).toBe(first);
  });

  it.each(['', 'plaintext-only'])('reaches an element with contenteditable="%s"', (value) => {
    render(
      <Dialog defaultOpen>
        <DialogContent aria-label="Settings">
          <button type="button">First</button>
          {createElement('div', {
            ref: (node: Element | null) => node?.setAttribute('contenteditable', value),
          })}
        </DialogContent>
      </Dialog>,
    );

    act(() => screen.getByText('First').focus());

    expect(pressTab(screen.getByText('First'))).toBe(true);
  });

  it('reaches a radio group in another shadow root with the same name', () => {
    render(
      <Dialog defaultOpen>
        <DialogContent aria-label="Settings">
          <button type="button">First</button>
          <input aria-label="Outside" name="size" type="radio" />
          {field('test-radio', '<input name="size" type="radio" />')}
        </DialogContent>
      </Dialog>,
    );

    const outside = screen.getByLabelText('Outside');

    act(() => outside.focus());

    expect(pressTab(outside)).toBe(true);
  });

  it('is left to the browser in a date field, which has more than one stop', () => {
    render(
      <Dialog defaultOpen>
        <DialogContent aria-label="Settings">
          <button type="button">First</button>
          <input aria-label="Date" type="date" />
        </DialogContent>
      </Dialog>,
    );

    const date = screen.getByLabelText('Date');

    act(() => date.focus());

    expect(pressTab(date)).toBe(true);
  });

  it('wraps back from a title with the initial focus, before the first control', () => {
    renderOpen(<h2 tabIndex={-1}>Title</h2>);

    const title = screen.getByText('Title');

    act(() => title.focus());

    expect(pressTab(title, true)).toBe(false);
    expect(document.activeElement).toBe(screen.getByText('Close settings'));
  });
});

describe('a dialog that closes with another one open inside', () => {
  it('closes that one too when its state is outside, and gives the focus back', async () => {
    const onInnerChange = vi.fn();

    render(<CloseAll onInnerChange={onInnerChange} />);

    const button = await openWith();

    await openWith('Open inner');
    await act(async () => fireEvent.click(screen.getByText('Close all')));

    expect(onInnerChange).toHaveBeenLastCalledWith(false, { reason: 'parent-close' });
    expect(document.activeElement).toBe(button);

    await openWith();

    expect(screen.getByTestId('inner').dataset.state).toBe('closed');
  });
});
