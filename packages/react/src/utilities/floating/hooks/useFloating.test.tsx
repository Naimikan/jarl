import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createElement, createRef, type ReactNode, type Ref, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { lockDocumentScroll } from '../helpers/layerStack';
import { finishClosing, stubPopoverApi } from './popover.test-utils';
import { useFloating, useFloatingInternal } from './useFloating';
import type { UseFloatingProps } from '../types/Floating.types';

stubPopoverApi();

afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, 'getAnimations');
});

const Floating = ({ label, ...props }: UseFloatingProps & { label: string }) => {
  const { open, setOpen, getFloatingProps, getTriggerProps } = useFloating(props);
  const floatingProps = getFloatingProps();
  const triggerProps = getTriggerProps();

  return (
    <>
      <button {...triggerProps} onClick={() => setOpen(!open)} type="button">
        Toggle {label}
      </button>
      <div data-testid={label} {...floatingProps}>
        <button type="button">Inside {label}</button>
      </div>
    </>
  );
};

// Controlled, and it stays open on a press outside: only its own button closes it.
const ClosedFromInside = () => {
  const [open, setOpen] = useState(false);
  const { getFloatingProps, getTriggerProps } = useFloating({
    initialFocus: 'first',
    onOpenChange: (next, { reason }) => reason !== 'outside-press' && setOpen(next),
    open,
  });

  return (
    <>
      <button {...getTriggerProps()} onClick={() => setOpen(!open)} type="button">
        Toggle a
      </button>
      <div data-testid="a" {...getFloatingProps()}>
        <button onClick={() => setOpen(false)} type="button">
          Close a
        </button>
      </div>
    </>
  );
};

// Two controlled elements, opened in order: "a", then "b" on top.
const Nested = () => {
  const [firstOpen, setFirstOpen] = useState(false);
  const [secondOpen, setSecondOpen] = useState(false);

  return (
    <>
      <Floating label="a" onOpenChange={setFirstOpen} open={firstOpen} />
      <Floating label="b" onOpenChange={setSecondOpen} open={secondOpen} />
    </>
  );
};

// A native dialog opened from inside the element, as another library's would be.
const WithDialogInside = () => {
  const { getFloatingProps } = useFloating({ defaultOpen: true });

  return (
    <div data-testid="a" {...getFloatingProps()}>
      <dialog>
        <button type="button">In dialog</button>
      </dialog>
    </div>
  );
};

// The element opened from inside a native dialog.
const InsideDialog = () => {
  const { getFloatingProps } = useFloating({ defaultOpen: true });

  return (
    <dialog>
      <button type="button">In dialog</button>
      <div data-testid="a" {...getFloatingProps()}>
        <button type="button">Inside a</button>
      </div>
    </dialog>
  );
};

// The trigger inside a popover that Jarl did not open, and the element rendered outside it.
const TriggerInPopover = () => {
  const { getFloatingProps, getTriggerProps } = useFloating({ defaultOpen: true });

  return (
    <>
      <div popover="auto">
        <button {...getTriggerProps()} type="button">
          Trigger
        </button>
      </div>
      <div data-testid="a" {...getFloatingProps()} />
    </>
  );
};

// "child" is rendered inside "parent", as a menu inside a panel.
const ParentAndChild = ({
  onChildOpenChange,
}: {
  onChildOpenChange?: UseFloatingProps['onOpenChange'];
}) => {
  const parent = useFloating();
  const child = useFloating({ onOpenChange: onChildOpenChange });

  return (
    <>
      <button onClick={() => parent.setOpen(true)} type="button">
        Open parent
      </button>
      <div data-testid="parent" {...parent.getFloatingProps()}>
        <button onClick={() => child.setOpen(true)} type="button">
          Open child
        </button>
        <button onClick={() => parent.setOpen(false)} type="button">
          Close parent
        </button>
        <div data-testid="child" {...child.getFloatingProps()} />
      </div>
    </>
  );
};

// Rendered only while it is open, so it leaves the document as soon as it closes.
const OnlyWhileOpen = (props: UseFloatingProps) => {
  const { open, setOpen, getFloatingProps } = useFloating({ initialFocus: 'first', ...props });

  return (
    <>
      <button onClick={() => setOpen(true)} type="button">
        Toggle a
      </button>
      {open ? (
        <div data-testid="a" {...getFloatingProps()}>
          <button onClick={() => setOpen(false)} type="button">
            Close a
          </button>
        </div>
      ) : null}
    </>
  );
};

// Opens with initialFocus, but has nothing inside to focus.
const Empty = () => {
  const { setOpen, getFloatingProps } = useFloating({ initialFocus: 'first' });
  const floatingProps = getFloatingProps();

  return (
    <>
      <button onClick={() => setOpen(true)} type="button">
        Toggle empty
      </button>
      <div data-testid="empty" {...floatingProps}>
        Nothing to focus
      </div>
    </>
  );
};

// Opens focusing the search field, which is not the first focusable element.
const WithRef = () => {
  const searchRef = useRef<HTMLInputElement>(null);
  const { open, setOpen, getFloatingProps, getTriggerProps } = useFloating({
    initialFocus: searchRef,
  });
  const floatingProps = getFloatingProps();
  const triggerProps = getTriggerProps();

  return (
    <>
      <button {...triggerProps} onClick={() => setOpen(!open)} type="button">
        Toggle search
      </button>
      <div {...floatingProps}>
        <button type="button">Filters</button>
        <input aria-label="Search" ref={searchRef} />
      </div>
    </>
  );
};

// A menu, and on top a tooltip opened on hover, which is transient. Its trigger is outside the menu.
const WithOwnRef = () => {
  const ref = useRef<HTMLDivElement>(null);
  const { open, setOpen, getFloatingProps, getTriggerProps } = useFloating({ initialFocus: ref });

  return (
    <>
      <button type="button" {...getTriggerProps({ onClick: () => setOpen(!open) })}>
        Toggle list
      </button>
      <div data-testid="list" {...getFloatingProps({ ref })}>
        <button type="button">Close</button>
      </div>
    </>
  );
};

const MenuAndTooltip = () => {
  const menu = useFloating({ defaultOpen: true });
  const tooltip = useFloatingInternal({ defaultOpen: true }, { isTransient: () => true });

  return (
    <>
      <div data-testid="menu" {...menu.getFloatingProps()} />
      <button {...tooltip.getTriggerProps()} type="button">
        Tooltip trigger
      </button>
      <div data-testid="tooltip" {...tooltip.getFloatingProps()} />
    </>
  );
};

const WithOwnProps = ({
  elementRef,
  triggerRef,
}: {
  elementRef: Ref<HTMLElement>;
  triggerRef: Ref<HTMLElement>;
}) => {
  const { getFloatingProps, getTriggerProps } = useFloating();

  return (
    <>
      <button {...getTriggerProps({ ref: triggerRef })} type="button">
        Trigger
      </button>
      <div {...getFloatingProps({ 'aria-label': 'Mine', id: 'ignored', ref: elementRef })} />
    </>
  );
};

const Layer = ({
  children,
  label,
  ...props
}: UseFloatingProps & { children?: ReactNode; label: string }) => (
  <div data-testid={label} {...useFloating(props).getFloatingProps()}>
    <button type="button">Inside {label}</button>
    {children}
  </div>
);

// React runs the effects of "child" before those of "parent", which contains it.
const OpenedTogether = ({ childOpen = false }: { childOpen?: boolean }) => {
  const [parentOpen, setParentOpen] = useState(false);
  const [open, setOpen] = useState(childOpen);

  return (
    <>
      <button
        onClick={() => {
          setParentOpen(true);
          setOpen(true);
        }}
        type="button"
      >
        Open both
      </button>
      <Layer initialFocus="first" label="parent" onOpenChange={setParentOpen} open={parentOpen}>
        <Layer initialFocus="first" label="child" onOpenChange={setOpen} open={open} />
      </Layer>
    </>
  );
};

// The first control of "outer" is inside "inner", rendered before its own.
const InnerFirst = ({ children }: { children?: ReactNode }) => {
  const [open, setOpen] = useState(false);
  const [inner, setInner] = useState(false);
  const outer = useFloating({ initialFocus: 'first', onOpenChange: setOpen, open });

  return (
    <>
      <button
        onClick={() => {
          setOpen(true);
          setInner(true);
        }}
        type="button"
      >
        Open both
      </button>
      <div data-testid="outer" {...outer.getFloatingProps()}>
        <Layer initialFocus="first" label="inner" onOpenChange={setInner} open={inner} />
        {children}
      </div>
    </>
  );
};

// "child" is open from the start, inside a parent that opens later, after "other".
const OpensOverOther = () => {
  const [open, setOpen] = useState(false);
  const [other, setOther] = useState(false);

  return (
    <>
      <button onClick={() => setOther(true)} type="button">
        Open other
      </button>
      <button onClick={() => setOpen(true)} type="button">
        Open parent
      </button>
      <Layer label="other" onOpenChange={setOther} open={other} />
      <Layer label="parent" onOpenChange={setOpen} open={open}>
        <Layer defaultOpen label="child" />
      </Layer>
    </>
  );
};

const WithHook = ({ hook: useCopy, open }: { hook: typeof useFloating; open: boolean }) => (
  <div data-testid="copy" {...useCopy({ open }).getFloatingProps()} />
);

// A control inside a web component: the document only sees its host as focused.
const defineField = () => {
  if (!customElements.get('test-field')) {
    customElements.define(
      'test-field',
      class extends HTMLElement {
        connectedCallback() {
          this.attachShadow({ mode: 'open' }).innerHTML = '<input />';
        }
      },
    );
  }
};

const WithField = () => {
  const { setOpen, getFloatingProps } = useFloating();

  return (
    <>
      <button onClick={() => setOpen(true)} type="button">
        Toggle a
      </button>
      <div data-testid="a" {...getFloatingProps()}>
        {createElement('test-field')}
      </div>
    </>
  );
};

/** Gives every element a running animation until the returned function is called. */
const holdAnimations = () => {
  let finish = () => {};
  const finished = new Promise<void>((resolve) => {
    finish = resolve;
  });

  HTMLElement.prototype.getAnimations = () =>
    [
      { effect: { getComputedTiming: () => ({ endTime: 200 }) }, finished },
    ] as unknown as Animation[];

  return async () => {
    Reflect.deleteProperty(HTMLElement.prototype, 'getAnimations');
    await act(async () => {
      finish();
      await finished;
    });
  };
};

const isShown = (label: string) => screen.getByTestId(label).matches(':popover-open');

const toggle = (label: string) => fireEvent.click(screen.getByText(`Toggle ${label}`));

// A press is decided when it ends: `pointerdown`, then `pointerup`.
const pressOutside = (target: Element = document.body, pointerType = 'mouse') => {
  fireEvent.pointerDown(target, { pointerType });
  fireEvent.pointerUp(target, { pointerType });
};

function PortalInside({ onOpenChange }: Pick<UseFloatingProps, 'onOpenChange'>) {
  const floating = useFloating({
    closeOnFocusOut: (target) => !target.closest('.portal'),
    defaultOpen: true,
    onOpenChange,
  });

  return (
    <>
      <div {...floating.getFloatingProps()} data-testid="a">
        <button type="button">Inside</button>
        {createPortal(
          <div className="portal">
            <button type="button">In the portal</button>
          </div>,
          document.body,
        )}
      </div>
      <button type="button">Elsewhere</button>
    </>
  );
}

describe('useFloating', () => {
  it('renders a manual popover with an id, closed by default', () => {
    render(<Floating label="a" />);

    const floating = screen.getByTestId('a');

    expect(floating.getAttribute('popover')).toBe('manual');
    expect(floating.id).not.toBe('');
    expect(floating.dataset.state).toBe('closed');
    expect(isShown('a')).toBe(false);
  });

  it('uses the given id', () => {
    render(<Floating id="menu" label="a" />);

    expect(screen.getByTestId('a').id).toBe('menu');
  });

  it('closes an element that is only rendered while it is open, and opens it again', async () => {
    const onClosed = vi.fn();

    render(<OnlyWhileOpen lockScroll onClosed={onClosed} />);

    const button = screen.getByText('Toggle a');

    for (const times of [1, 2]) {
      act(() => button.focus());
      await act(async () => fireEvent.click(button));

      expect(isShown('a')).toBe(true);
      expect(document.activeElement).toBe(screen.getByText('Close a'));

      await act(async () => fireEvent.click(screen.getByText('Close a')));

      expect(screen.queryByTestId('a')).toBeNull();
      expect(document.activeElement).toBe(button);
      expect(document.documentElement.style.overflow).toBe('');
      expect(onClosed).toHaveBeenCalledTimes(times);
    }
  });

  it('shows the popover when it opens and hides it once closed', async () => {
    const onOpened = vi.fn();
    const onClosed = vi.fn();

    render(<Floating label="a" onClosed={onClosed} onOpened={onOpened} />);

    toggle('a');

    expect(isShown('a')).toBe(true);
    expect(screen.getByTestId('a').dataset.state).toBe('open');
    await waitFor(() => expect(onOpened).toHaveBeenCalledTimes(1));

    toggle('a');

    expect(screen.getByTestId('a').dataset.state).toBe('closed');
    await waitFor(() => expect(onClosed).toHaveBeenCalledTimes(1));
    expect(isShown('a')).toBe(false);
  });

  it('marks the first frame after opening and the time while closing', async () => {
    render(<Floating label="a" />);

    const floating = screen.getByTestId('a');

    toggle('a');

    expect(floating.hasAttribute('data-starting-style')).toBe(true);
    await waitFor(() => expect(floating.hasAttribute('data-starting-style')).toBe(false));

    toggle('a');

    expect(floating.hasAttribute('data-ending-style')).toBe(true);
    expect(isShown('a')).toBe(true);
    await waitFor(() => expect(floating.hasAttribute('data-ending-style')).toBe(false));
    expect(isShown('a')).toBe(false);
  });

  it('starts open with defaultOpen', () => {
    render(<Floating defaultOpen label="a" />);

    expect(isShown('a')).toBe(true);
    expect(screen.getByTestId('a').dataset.state).toBe('open');
  });

  it('follows open when controlled and asks onOpenChange', () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<Floating label="a" onOpenChange={onOpenChange} open={false} />);

    toggle('a');

    expect(onOpenChange).toHaveBeenCalledWith(true, { reason: 'programmatic' });
    expect(isShown('a')).toBe(false);

    rerender(<Floating label="a" onOpenChange={onOpenChange} open />);

    expect(isShown('a')).toBe(true);
  });

  describe('the stack', () => {
    const openBoth = () => {
      render(<Nested />);
      toggle('a');
      toggle('b');
    };

    it('closes only the last opened on Escape, one per key press', async () => {
      openBoth();

      fireEvent.keyDown(document.body, { key: 'Escape' });

      expect(screen.getByTestId('b').dataset.state).toBe('closed');
      expect(screen.getByTestId('a').dataset.state).toBe('open');

      fireEvent.keyDown(document.body, { key: 'Escape' });

      expect(screen.getByTestId('a').dataset.state).toBe('closed');

      await finishClosing();
    });

    it('closes every element a press is outside of, with one press', async () => {
      const onOpenChange = vi.fn();

      render(
        <>
          <Floating label="a" onOpenChange={onOpenChange} />
          <Floating label="b" />
        </>,
      );

      toggle('a');
      toggle('b');
      pressOutside();

      expect(screen.getByTestId('b').dataset.state).toBe('closed');
      expect(screen.getByTestId('a').dataset.state).toBe('closed');
      expect(onOpenChange).toHaveBeenLastCalledWith(false, {
        event: expect.any(Event),
        reason: 'outside-press',
      });

      await finishClosing();
    });

    it('keeps the elements below open when the one on top does not close on a press outside', () => {
      render(
        <>
          <Floating label="a" />
          <Floating closeOnOutsidePress={false} label="b" />
        </>,
      );

      toggle('a');
      toggle('b');
      pressOutside();

      expect(screen.getByTestId('b').dataset.state).toBe('open');
      expect(screen.getByTestId('a').dataset.state).toBe('open');
    });

    it('still closes the elements below one that declines the press in onOpenChange', async () => {
      render(
        <>
          <Floating label="b" />
          <ClosedFromInside />
        </>,
      );

      toggle('b');
      toggle('a');
      pressOutside();

      expect(screen.getByTestId('a').dataset.state).toBe('open');
      expect(screen.getByTestId('b').dataset.state).toBe('closed');

      await finishClosing();
    });

    it('treats a press inside an element below as outside the one on top', async () => {
      openBoth();

      pressOutside(screen.getByText('Inside a'));

      expect(screen.getByTestId('b').dataset.state).toBe('closed');
      expect(screen.getByTestId('a').dataset.state).toBe('open');

      await finishClosing();
    });

    it('closes on a press of its trigger without opening again', async () => {
      render(<Floating defaultOpen label="a" />);

      const trigger = screen.getByText('Toggle a');

      pressOutside(trigger);
      fireEvent.click(trigger);

      expect(screen.getByTestId('a').dataset.state).toBe('closed');

      await finishClosing();
    });

    it('ignores Escape while an IME is composing text', () => {
      render(<Floating defaultOpen label="a" />);

      fireEvent.keyDown(document.body, { isComposing: true, key: 'Escape' });

      expect(screen.getByTestId('a').dataset.state).toBe('open');
    });

    it('closes the elements inside one that closes', async () => {
      const onChildOpenChange = vi.fn();

      render(<ParentAndChild onChildOpenChange={onChildOpenChange} />);

      fireEvent.click(screen.getByText('Open parent'));
      fireEvent.click(screen.getByText('Open child'));
      // A click, with no press before it: as with the keyboard.
      fireEvent.click(screen.getByText('Close parent'));

      expect(screen.getByTestId('child').dataset.state).toBe('closed');
      expect(onChildOpenChange).toHaveBeenLastCalledWith(false, { reason: 'parent-close' });

      await finishClosing();
    });

    it('leaves open the elements on top that are not inside the one that closes', async () => {
      render(
        <>
          <ParentAndChild />
          <Floating label="b" />
        </>,
      );

      fireEvent.click(screen.getByText('Open parent'));
      toggle('b');
      fireEvent.click(screen.getByText('Close parent'));

      expect(screen.getByTestId('b').dataset.state).toBe('open');

      await finishClosing();
    });

    it.each([
      ['opened together', false],
      ['when the one inside was open already', true],
    ])('puts an element inside another above it, %s', async (_, childOpen) => {
      const show = vi.spyOn(HTMLElement.prototype, 'showPopover');

      render(<OpenedTogether childOpen={childOpen} />);

      const button = screen.getByText('Open both');

      act(() => button.focus());
      await act(async () => fireEvent.click(button));

      // The browser shows the last one on top.
      expect(show.mock.contexts.at(-1)).toBe(screen.getByTestId('child'));

      fireEvent.keyDown(document.body, { key: 'Escape' });

      expect(screen.getByTestId('child').dataset.state).toBe('closed');
      expect(screen.getByTestId('parent').dataset.state).toBe('open');

      fireEvent.keyDown(document.body, { key: 'Escape' });

      expect(screen.getByTestId('parent').dataset.state).toBe('closed');
      expect(document.activeElement).toBe(button);

      await finishClosing();
    });

    it('moves focus into the element on top when two open together, and back one at a time', async () => {
      render(<OpenedTogether />);

      const button = screen.getByText('Open both');

      act(() => button.focus());
      await act(async () => fireEvent.click(button));

      expect(document.activeElement).toBe(screen.getByText('Inside child'));

      fireEvent.keyDown(document.body, { key: 'Escape' });

      expect(document.activeElement).toBe(screen.getByText('Inside parent'));

      await finishClosing();
    });

    it('gives the focus back to the outer element when the one inside comes before its controls', async () => {
      render(
        <InnerFirst>
          <button type="button">Own control</button>
        </InnerFirst>,
      );
      await act(async () => fireEvent.click(screen.getByText('Open both')));

      expect(document.activeElement).toBe(screen.getByText('Inside inner'));

      fireEvent.keyDown(document.body, { key: 'Escape' });

      expect(document.activeElement).toBe(screen.getByText('Own control'));

      await finishClosing();
    });

    it('gives the focus back to the outer element itself when it has nothing else to focus', async () => {
      render(<InnerFirst />);
      await act(async () => fireEvent.click(screen.getByText('Open both')));

      expect(document.activeElement).toBe(screen.getByText('Inside inner'));

      fireEvent.keyDown(document.body, { key: 'Escape' });

      expect(document.activeElement).toBe(screen.getByTestId('outer'));

      await finishClosing();
    });

    it('keeps an element that opens, and what is open inside it, above the others', async () => {
      const show = vi.spyOn(HTMLElement.prototype, 'showPopover');

      render(<OpensOverOther />);
      await act(async () => fireEvent.click(screen.getByText('Open other')));
      await act(async () => fireEvent.click(screen.getByText('Open parent')));

      expect(show.mock.contexts.slice(-2)).toEqual([
        screen.getByTestId('parent'),
        screen.getByTestId('child'),
      ]);

      for (const label of ['child', 'parent', 'other']) {
        expect(screen.getByTestId(label).dataset.state).toBe('open');
        fireEvent.keyDown(document.body, { key: 'Escape' });
        expect(screen.getByTestId(label).dataset.state).toBe('closed');
      }

      await finishClosing();
    });

    it('puts an element of another copy of Jarl above the one it is inside', async () => {
      vi.resetModules();
      const copy = await import('./useFloating');
      const show = vi.spyOn(HTMLElement.prototype, 'showPopover');

      expect(copy.useFloating).not.toBe(useFloating);

      const both = (open: boolean) => (
        <Layer label="parent" open={open}>
          <WithHook hook={copy.useFloating} open={open} />
        </Layer>
      );
      const { rerender } = render(both(false));

      await act(async () => rerender(both(true)));

      expect(show.mock.contexts.at(-1)).toBe(screen.getByTestId('copy'));
    });

    it('does not ask the elements inside to close when they unmount together', () => {
      const onChildOpenChange = vi.fn();
      const { unmount } = render(<ParentAndChild onChildOpenChange={onChildOpenChange} />);

      fireEvent.click(screen.getByText('Open parent'));
      fireEvent.click(screen.getByText('Open child'));
      onChildOpenChange.mockClear();
      unmount();

      expect(onChildOpenChange).not.toHaveBeenCalled();
    });

    it('closes a transient element and the one below on a press outside both', async () => {
      render(<MenuAndTooltip />);

      fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
      fireEvent.pointerUp(document.body, { pointerType: 'mouse' });

      expect(screen.getByTestId('tooltip').dataset.state).toBe('closed');
      expect(screen.getByTestId('menu').dataset.state).toBe('closed');

      await finishClosing();
    });

    it('closes the element below a transient one on a press of the transient trigger', async () => {
      render(<MenuAndTooltip />);

      fireEvent.pointerDown(screen.getByText('Tooltip trigger'), { pointerType: 'mouse' });
      fireEvent.pointerUp(screen.getByText('Tooltip trigger'), { pointerType: 'mouse' });

      expect(screen.getByTestId('tooltip').dataset.state).toBe('open');
      expect(screen.getByTestId('menu').dataset.state).toBe('closed');

      await finishClosing();
    });

    it('keeps the element open on a press inside it', () => {
      openBoth();

      pressOutside(screen.getByText('Inside b'));

      expect(screen.getByTestId('b').dataset.state).toBe('open');
    });

    it('closes when the press ends, not when it starts', async () => {
      openBoth();

      fireEvent.pointerDown(document.body, { pointerType: 'touch' });

      expect(screen.getByTestId('b').dataset.state).toBe('open');

      fireEvent.pointerUp(document.body, { pointerType: 'touch' });

      expect(screen.getByTestId('b').dataset.state).toBe('closed');
      expect(screen.getByTestId('a').dataset.state).toBe('closed');

      await finishClosing();
    });

    it('stays open when the press started inside, as a text selection dragged out', () => {
      openBoth();

      fireEvent.pointerDown(screen.getByText('Inside b'), { pointerType: 'mouse' });
      fireEvent.pointerUp(document.body, { pointerType: 'mouse' });

      expect(screen.getByTestId('b').dataset.state).toBe('open');
      expect(screen.getByTestId('a').dataset.state).toBe('open');
    });

    it('closes only the elements a press both started and ended outside of', async () => {
      openBoth();

      fireEvent.pointerDown(screen.getByText('Inside a'), { pointerType: 'mouse' });
      fireEvent.pointerUp(document.body, { pointerType: 'mouse' });

      expect(screen.getByTestId('b').dataset.state).toBe('closed');
      expect(screen.getByTestId('a').dataset.state).toBe('open');

      await finishClosing();
    });

    it('asks an element inside another to close once when a press closes both', async () => {
      const onChildOpenChange = vi.fn();

      render(<ParentAndChild onChildOpenChange={onChildOpenChange} />);

      fireEvent.click(screen.getByText('Open parent'));
      fireEvent.click(screen.getByText('Open child'));
      onChildOpenChange.mockClear();
      pressOutside();

      expect(screen.getByTestId('parent').dataset.state).toBe('closed');
      expect(screen.getByTestId('child').dataset.state).toBe('closed');
      expect(onChildOpenChange).toHaveBeenCalledOnce();
      expect(onChildOpenChange).toHaveBeenCalledWith(false, {
        event: expect.any(Event),
        reason: 'outside-press',
      });

      await finishClosing();
    });

    it('stays open when the press moves back in before it ends', () => {
      openBoth();

      fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
      fireEvent.pointerUp(screen.getByText('Inside b'), { pointerType: 'mouse' });

      expect(screen.getByTestId('b').dataset.state).toBe('open');
    });

    it('stays open when the browser cancels the press, as when a touch scrolls', () => {
      openBoth();

      fireEvent.pointerDown(document.body, { pointerType: 'touch' });
      fireEvent.pointerCancel(document.body, { pointerType: 'touch' });
      fireEvent.pointerUp(document.body, { pointerType: 'mouse' });

      expect(screen.getByTestId('b').dataset.state).toBe('open');
    });

    it('ignores a click with no press, as from the keyboard', () => {
      openBoth();

      fireEvent.click(document.body);

      expect(screen.getByTestId('b').dataset.state).toBe('open');
    });

    it('passes the reason and the event to onOpenChange', async () => {
      const onOpenChange = vi.fn();

      render(<Floating defaultOpen label="a" onOpenChange={onOpenChange} />);
      fireEvent.keyDown(document.body, { key: 'Escape' });

      expect(onOpenChange).toHaveBeenCalledWith(false, {
        reason: 'escape',
        event: expect.any(KeyboardEvent),
      });

      await finishClosing();
    });

    it('blocks the elements below when the one on top does not close', () => {
      render(
        <>
          <Floating defaultOpen label="a" />
          <Floating closeOnEscape={false} closeOnOutsidePress={false} defaultOpen label="b" />
        </>,
      );

      fireEvent.keyDown(document.body, { key: 'Escape' });
      pressOutside();

      expect(screen.getByTestId('a').dataset.state).toBe('open');
      expect(screen.getByTestId('b').dataset.state).toBe('open');
    });

    it('stays open when a widget inside handled Escape itself', () => {
      render(<Floating defaultOpen label="a" />);

      const inside = screen.getByText('Inside a');

      inside.addEventListener('keydown', (event) => event.preventDefault());
      fireEvent.keyDown(inside, { key: 'Escape' });

      expect(screen.getByTestId('a').dataset.state).toBe('open');
    });

    describe('with dialogs and popovers that Jarl did not open', () => {
      const appended: Element[] = [];

      afterEach(() => {
        for (const each of appended.splice(0)) {
          each.remove();
        }
      });

      const append = (element: Element) => {
        appended.push(element);
        document.body.append(element);
      };

      const pressEscape = (target: Element) => !fireEvent.keyDown(target, { key: 'Escape' });

      const showDialog = () => {
        const dialog = document.querySelector('dialog') as HTMLDialogElement;

        dialog.showModal();

        return dialog;
      };

      it('leaves Escape to a dialog on top that has the focus', () => {
        render(<WithDialogInside />);
        showDialog();

        const prevented = pressEscape(screen.getByText('In dialog'));

        expect(screen.getByTestId('a').dataset.state).toBe('open');
        expect(prevented).toBe(false);
      });

      it('closes an element opened from inside a dialog, with the focus in the dialog', async () => {
        render(<InsideDialog />);
        showDialog();

        const prevented = pressEscape(screen.getByText('In dialog'));

        expect(screen.getByTestId('a').dataset.state).toBe('closed');
        expect(prevented).toBe(true);

        await finishClosing();
      });

      it('closes an element opened from inside a dialog, with the focus in the element', async () => {
        render(<InsideDialog />);
        showDialog();

        pressEscape(screen.getByText('Inside a'));

        expect(screen.getByTestId('a').dataset.state).toBe('closed');

        await finishClosing();
      });

      it('leaves Escape to another popover that has the focus', () => {
        render(<Floating defaultOpen label="a" />);

        const popover = document.createElement('div');
        const button = document.createElement('button');

        popover.popover = 'auto';
        popover.append(button);
        append(popover);
        popover.showPopover();

        const prevented = pressEscape(button);

        expect(screen.getByTestId('a').dataset.state).toBe('open');
        expect(prevented).toBe(false);
      });

      it('leaves Escape to a dialog inside a shadow root', () => {
        render(<Floating defaultOpen label="a" />);

        const host = document.createElement('div');
        const dialog = document.createElement('dialog');
        const button = document.createElement('button');

        host.attachShadow({ mode: 'open' }).append(dialog);
        dialog.append(button);
        append(host);
        dialog.showModal();

        pressEscape(button);

        expect(screen.getByTestId('a').dataset.state).toBe('open');
      });

      it('leaves Escape to a modal dialog above it, with the focus on the body', () => {
        render(<WithDialogInside />);
        showDialog();

        const prevented = pressEscape(document.body);

        expect(screen.getByTestId('a').dataset.state).toBe('open');
        expect(prevented).toBe(false);
      });

      it('closes an element whose trigger is inside another popover', async () => {
        render(<TriggerInPopover />);
        (document.querySelector('[popover="auto"]') as HTMLElement).showPopover();

        const prevented = pressEscape(screen.getByText('Trigger'));

        expect(screen.getByTestId('a').dataset.state).toBe('closed');
        expect(prevented).toBe(true);

        await finishClosing();
      });

      it('closes as before once the dialog closes', async () => {
        render(<WithDialogInside />);
        showDialog().close();

        pressEscape(screen.getByText('In dialog'));

        expect(screen.getByTestId('a').dataset.state).toBe('closed');

        await finishClosing();
      });
    });

    it('shares the stack with other copies of Jarl on the page', () => {
      render(<Floating defaultOpen label="a" />);

      // Another copy of Jarl opens a layer of its own on top, through the shared registry.
      const registry = (globalThis as Record<symbol, { layers: unknown[] }>)[
        Symbol.for('jarl.layers.v1')
      ];
      const dismiss = vi.fn();

      registry?.layers.push({
        contains: () => false,
        dismiss,
        isDismissable: () => true,
        isTransient: () => false,
        modal: false,
      });
      fireEvent.keyDown(document.body, { key: 'Escape' });

      expect(dismiss).toHaveBeenCalledWith('escape', expect.any(KeyboardEvent));
      expect(screen.getByTestId('a').dataset.state).toBe('open');

      registry?.layers.pop();
    });

    it('removes its document listeners once nothing is open', () => {
      const removeEventListener = vi.spyOn(document, 'removeEventListener');
      const { unmount } = render(<Floating defaultOpen label="a" />);

      unmount();

      expect(removeEventListener).toHaveBeenCalledWith('keydown', expect.any(Function));
      removeEventListener.mockRestore();
    });
  });

  it('sets your refs and keeps your props, with the id of the hook', () => {
    const elementRef = createRef<HTMLElement>();
    const triggerRef = createRef<HTMLElement>();

    render(<WithOwnProps elementRef={elementRef} triggerRef={triggerRef} />);

    expect(triggerRef.current).toBe(screen.getByText('Trigger'));
    expect(elementRef.current?.getAttribute('aria-label')).toBe('Mine');
    expect(elementRef.current?.getAttribute('popover')).toBe('manual');
    expect(elementRef.current?.id).not.toBe('ignored');
  });

  describe('focus', () => {
    const openWithKeyboard = async (label: string) => {
      const trigger = screen.getByText(`Toggle ${label}`);

      trigger.focus();
      fireEvent.click(trigger);
      await act(async () => {
        await new Promise(requestAnimationFrame);
      });

      return trigger;
    };

    it('stays on the trigger when the element opens, by default', async () => {
      render(<Floating label="a" />);

      const trigger = await openWithKeyboard('a');

      expect(document.activeElement).toBe(trigger);
      expect(screen.getByTestId('a').hasAttribute('tabindex')).toBe(false);
    });

    it("moves to the first focusable element with initialFocus='first'", async () => {
      render(<Floating initialFocus="first" label="a" />);

      await openWithKeyboard('a');

      expect(document.activeElement).toBe(screen.getByText('Inside a'));
    });

    it("moves to the first focusable element while the window has no focus, where :focus doesn't match", async () => {
      const matches = Element.prototype.matches;

      Element.prototype.matches = function matchesWithoutWindowFocus(
        this: Element,
        selector: string,
      ) {
        return selector === ':focus' ? false : matches.call(this, selector);
      } as typeof matches;

      try {
        render(<Floating initialFocus="first" label="a" />);
        await openWithKeyboard('a');

        expect(document.activeElement).toBe(screen.getByText('Inside a'));
      } finally {
        Element.prototype.matches = matches;
      }
    });

    it('moves to the element itself when there is nothing inside to focus', async () => {
      render(<Empty />);
      await openWithKeyboard('empty');

      const floating = screen.getByTestId('empty');

      expect(floating.getAttribute('tabindex')).toBe('-1');
      expect(document.activeElement).toBe(floating);
    });

    it('moves to the element of the initialFocus ref, and back to the trigger on Escape', async () => {
      render(<WithRef />);

      const trigger = await openWithKeyboard('search');

      expect(document.activeElement).toBe(screen.getByLabelText('Search'));

      fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' });

      expect(document.activeElement).toBe(trigger);

      await finishClosing();
    });

    it('moves to the element itself with a ref to it, past the controls inside', async () => {
      render(<WithOwnRef />);
      await openWithKeyboard('list');

      expect(document.activeElement).toBe(screen.getByTestId('list'));
    });

    it('goes back to where it was when it is inside the element at closing', async () => {
      render(<Floating label="a" />);

      const toggleButton = screen.getByText('Toggle a');

      toggleButton.focus();
      fireEvent.click(toggleButton);
      await act(async () => {
        await new Promise(requestAnimationFrame);
      });
      screen.getByText('Inside a').focus();
      fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' });

      await waitFor(() => expect(document.activeElement).toBe(toggleButton));
    });

    it('goes back when it is inside a web component of the element', async () => {
      defineField();

      render(<WithField />);

      const button = screen.getByText('Toggle a');

      act(() => button.focus());
      await act(async () => fireEvent.click(button));

      const field = screen.getByTestId('a').querySelector('test-field');

      act(() => field?.shadowRoot?.querySelector('input')?.focus());

      expect(document.activeElement).toBe(field);

      await act(async () => fireEvent.keyDown(document.body, { key: 'Escape' }));

      expect(document.activeElement).toBe(button);
    });

    it('stays where the user moved it', async () => {
      render(
        <>
          <Floating label="a" />
          <button type="button">Elsewhere</button>
        </>,
      );

      screen.getByText('Toggle a').focus();
      toggle('a');
      await act(async () => {
        await new Promise(requestAnimationFrame);
      });
      screen.getByText('Elsewhere').focus();
      toggle('a');

      await waitFor(() => expect(isShown('a')).toBe(false));
      expect(document.activeElement).toBe(screen.getByText('Elsewhere'));
    });

    it('goes back as soon as the element starts closing, which is inert while it fades', async () => {
      render(<Floating label="a" />);

      const toggleButton = screen.getByText('Toggle a');
      const floating = screen.getByTestId('a');

      toggleButton.focus();
      fireEvent.click(toggleButton);
      await act(async () => {
        await new Promise(requestAnimationFrame);
      });
      screen.getByText('Inside a').focus();

      const finishAnimations = holdAnimations();

      fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' });

      expect(floating.hasAttribute('data-ending-style')).toBe(true);
      expect(floating.hasAttribute('inert')).toBe(true);
      expect(document.activeElement).toBe(toggleButton);

      await finishAnimations();

      expect(isShown('a')).toBe(false);
      expect(floating.hasAttribute('inert')).toBe(false);
    });

    it('goes to the trigger when it was nowhere before opening', async () => {
      render(<Floating label="a" />);

      // A click that does not focus the button, as in Safari.
      toggle('a');
      await act(async () => {
        await new Promise(requestAnimationFrame);
      });
      screen.getByText('Inside a').focus();
      fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' });

      await waitFor(() => expect(isShown('a')).toBe(false));
      expect(document.activeElement).toBe(screen.getByText('Toggle a'));
    });

    it('goes to the trigger when it went inside and the browser dropped it before closing', async () => {
      render(<Floating label="a" />);

      toggle('a');
      await act(async () => {
        await new Promise(requestAnimationFrame);
      });
      screen.getByText('Inside a').focus();
      // The element turned inert and the browser moved focus to the body.
      (document.activeElement as HTMLElement).blur();
      fireEvent.keyDown(document.body, { key: 'Escape' });

      await waitFor(() => expect(isShown('a')).toBe(false));
      expect(document.activeElement).toBe(screen.getByText('Toggle a'));
    });

    it('stays on the body when it was nowhere before opening and never went inside', async () => {
      render(<Floating label="a" />);

      // Opened without focus, as a tooltip on hover.
      toggle('a');
      await act(async () => {
        await new Promise(requestAnimationFrame);
      });
      fireEvent.keyDown(document.body, { key: 'Escape' });

      await waitFor(() => expect(isShown('a')).toBe(false));
      expect(document.activeElement).toBe(document.body);
    });

    it('is left where a press outside puts it', async () => {
      render(<Floating initialFocus="first" label="a" />);
      const trigger = await openWithKeyboard('a');
      const focusTrigger = vi.spyOn(trigger, 'focus');

      expect(document.activeElement).toBe(screen.getByText('Inside a'));

      pressOutside();

      await waitFor(() => expect(isShown('a')).toBe(false));
      expect(focusTrigger).not.toHaveBeenCalled();
    });

    it('goes back after a press outside that the element ignored, when it closes later', async () => {
      render(<ClosedFromInside />);
      const trigger = await openWithKeyboard('a');

      // The press moves focus to the page, then the user comes back to close it.
      pressOutside();
      (document.activeElement as HTMLElement).blur();
      screen.getByText('Close a').focus();
      fireEvent.click(screen.getByText('Close a'));

      await waitFor(() => expect(isShown('a')).toBe(false));
      expect(document.activeElement).toBe(trigger);
    });

    it('is not restored with restoreFocus={false}', async () => {
      render(<Floating label="a" restoreFocus={false} />);

      screen.getByText('Toggle a').focus();
      toggle('a');
      await act(async () => {
        await new Promise(requestAnimationFrame);
      });
      screen.getByText('Inside a').focus();
      fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' });

      await waitFor(() => expect(isShown('a')).toBe(false));
      expect(document.activeElement).not.toBe(screen.getByText('Toggle a'));
    });
  });

  describe('closeOnOutsidePress as a function', () => {
    // Another library's content, rendered at the end of the body through a portal.
    const appendPortal = () => {
      const portal = document.createElement('div');

      portal.className = 'portal';
      document.body.append(portal);

      return portal;
    };

    const insidePortal = (event: PointerEvent) => !(event.target as Element).closest?.('.portal');

    afterEach(() => {
      for (const portal of document.querySelectorAll('.portal')) {
        portal.remove();
      }
    });

    it('counts a press it turns down as inside: neither the element nor the ones below close', async () => {
      render(
        <>
          <Floating defaultOpen label="a" />
          <Floating closeOnOutsidePress={insidePortal} defaultOpen label="b" />
        </>,
      );

      pressOutside(appendPortal());

      expect(screen.getByTestId('a').dataset.state).toBe('open');
      expect(screen.getByTestId('b').dataset.state).toBe('open');

      pressOutside();

      expect(screen.getByTestId('a').dataset.state).toBe('closed');
      expect(screen.getByTestId('b').dataset.state).toBe('closed');

      await finishClosing();
    });

    it('keeps pointer cancellation: a press that starts or ends in the content closes nothing', () => {
      render(<Floating closeOnOutsidePress={insidePortal} defaultOpen label="a" />);

      const portal = appendPortal();

      fireEvent.pointerDown(portal, { pointerType: 'mouse' });
      fireEvent.pointerUp(document.body, { pointerType: 'mouse' });

      expect(screen.getByTestId('a').dataset.state).toBe('open');

      fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
      fireEvent.pointerUp(portal, { pointerType: 'mouse' });

      expect(screen.getByTestId('a').dataset.state).toBe('open');
    });

    it('gets the pointer event of the press', async () => {
      const closeOnOutsidePress = vi.fn(() => true);

      render(<Floating closeOnOutsidePress={closeOnOutsidePress} defaultOpen label="a" />);
      pressOutside();

      expect(closeOnOutsidePress).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'pointerup' }),
      );
      expect(screen.getByTestId('a').dataset.state).toBe('closed');

      await finishClosing();
    });

    it('is not asked about Escape', async () => {
      const closeOnOutsidePress = vi.fn(() => false);

      render(<Floating closeOnOutsidePress={closeOnOutsidePress} defaultOpen label="a" />);
      fireEvent.keyDown(document.body, { key: 'Escape' });

      expect(closeOnOutsidePress).not.toHaveBeenCalled();
      expect(screen.getByTestId('a').dataset.state).toBe('closed');

      await finishClosing();
    });
  });

  describe('closeOnFocusOut', () => {
    const renderWithElsewhere = (props: UseFloatingProps) =>
      render(
        <>
          <Floating defaultOpen label="a" {...props} />
          <button type="button">Elsewhere</button>
        </>,
      );

    it('closes when focus moves out of the element and the trigger', async () => {
      const onOpenChange = vi.fn();

      renderWithElsewhere({ closeOnFocusOut: true, onOpenChange });

      fireEvent.blur(screen.getByText('Inside a'), { relatedTarget: screen.getByText('Toggle a') });

      expect(screen.getByTestId('a').dataset.state).toBe('open');

      fireEvent.blur(screen.getByText('Inside a'), {
        relatedTarget: screen.getByText('Elsewhere'),
      });

      expect(screen.getByTestId('a').dataset.state).toBe('closed');
      expect(onOpenChange).toHaveBeenCalledWith(
        false,
        expect.objectContaining({ reason: 'focus-out' }),
      );

      await finishClosing();
    });

    it('lets the focus go where it is moving', async () => {
      render(
        <>
          <Floating closeOnFocusOut defaultOpen label="a" />
          <button type="button">Elsewhere</button>
        </>,
      );

      const inside = screen.getByText('Inside a');

      act(() => inside.focus());
      // As the browser does: the blur comes with the focus on the body, before the next focus.
      act(() => inside.blur());
      fireEvent.blur(inside, { relatedTarget: screen.getByText('Elsewhere') });

      expect(screen.getByTestId('a').dataset.state).toBe('closed');
      expect(document.activeElement).toBe(document.body);

      await finishClosing();
    });

    it('stays open when focus leaves the window, and by default', () => {
      const { unmount } = renderWithElsewhere({ closeOnFocusOut: true });

      fireEvent.blur(screen.getByText('Inside a'), { relatedTarget: null });

      expect(screen.getByTestId('a').dataset.state).toBe('open');

      unmount();
      renderWithElsewhere({});
      fireEvent.blur(screen.getByText('Inside a'), {
        relatedTarget: screen.getByText('Elsewhere'),
      });

      expect(screen.getByTestId('a').dataset.state).toBe('open');
    });

    it('follows focus that a function let into other content, and closes once it reaches the page', async () => {
      const onOpenChange = vi.fn();

      renderWithElsewhere({
        closeOnFocusOut: (target) => !target.closest('.portal'),
        onOpenChange,
      });

      const portal = document.createElement('div');
      const first = document.createElement('button');
      const second = document.createElement('button');

      portal.className = 'portal';
      portal.append(first, second);
      document.body.append(portal);

      try {
        fireEvent.blur(screen.getByText('Inside a'), { relatedTarget: first });
        fireEvent.focusIn(first, { relatedTarget: screen.getByText('Inside a') });
        fireEvent.focusIn(second, { relatedTarget: first });

        expect(screen.getByTestId('a').dataset.state).toBe('open');

        // Back to the trigger, as a select does when it closes: still open.
        fireEvent.focusIn(screen.getByText('Toggle a'), { relatedTarget: second });

        expect(screen.getByTestId('a').dataset.state).toBe('open');

        fireEvent.blur(screen.getByText('Toggle a'), { relatedTarget: first });
        fireEvent.focusIn(first, { relatedTarget: screen.getByText('Toggle a') });
        fireEvent.focusIn(screen.getByText('Elsewhere'), { relatedTarget: first });

        expect(screen.getByTestId('a').dataset.state).toBe('closed');
        expect(onOpenChange).toHaveBeenCalledTimes(1);
        expect(onOpenChange).toHaveBeenCalledWith(
          false,
          expect.objectContaining({ reason: 'focus-out' }),
        );
      } finally {
        portal.remove();
      }

      await finishClosing();
    });

    it('closes once, when React brings the blur of a portal it rendered up to the element', async () => {
      const onOpenChange = vi.fn();

      render(<PortalInside onOpenChange={onOpenChange} />);

      const inPortal = screen.getByText('In the portal');
      const elsewhere = screen.getByText('Elsewhere');

      act(() => screen.getByText('Inside').focus());
      act(() => inPortal.focus());

      expect(screen.getByTestId('a').dataset.state).toBe('open');

      act(() => elsewhere.focus());

      expect(screen.getByTestId('a').dataset.state).toBe('closed');
      expect(onOpenChange).toHaveBeenCalledTimes(1);

      await finishClosing();
    });

    it('does not close for focus that reaches the other content from the page, not from the element', () => {
      renderWithElsewhere({ closeOnFocusOut: (target) => !target.closest('.portal') });

      const portal = document.createElement('div');
      const inPortal = document.createElement('button');

      portal.className = 'portal';
      portal.append(inPortal);
      document.body.append(portal);

      try {
        fireEvent.focusIn(inPortal, { relatedTarget: screen.getByText('Elsewhere') });
        fireEvent.focusIn(screen.getByText('Elsewhere'), { relatedTarget: inPortal });

        expect(screen.getByTestId('a').dataset.state).toBe('open');
      } finally {
        portal.remove();
      }
    });

    it('does not close for focus that moves around the page, outside the element', () => {
      renderWithElsewhere({ closeOnFocusOut: () => true });

      fireEvent.focusIn(screen.getByText('Elsewhere'), { relatedTarget: document.body });

      expect(screen.getByTestId('a').dataset.state).toBe('open');
    });

    it('asks a function where focus went', async () => {
      const closeOnFocusOut = vi.fn((target: Element) => target.textContent !== 'Elsewhere');

      renderWithElsewhere({ closeOnFocusOut });

      fireEvent.blur(screen.getByText('Inside a'), {
        relatedTarget: screen.getByText('Elsewhere'),
      });

      expect(closeOnFocusOut).toHaveBeenCalledWith(screen.getByText('Elsewhere'));
      expect(screen.getByTestId('a').dataset.state).toBe('open');

      fireEvent.blur(screen.getByText('Inside a'), { relatedTarget: document.body });

      expect(screen.getByTestId('a').dataset.state).toBe('closed');

      await finishClosing();
    });
  });

  describe('scroll lock', () => {
    const root = document.documentElement;
    const { body } = document;

    afterEach(() => {
      root.style.overflow = '';
      body.style.overflow = '';
      root.style.removeProperty('scrollbar-gutter');
    });

    it('leaves the page scrolling by default', () => {
      render(<Floating label="a" />);

      toggle('a');

      expect(root.style.overflow).toBe('');
    });

    it('locks the page while open and unlocks it once closed', async () => {
      const onClosed = vi.fn();

      render(<Floating label="a" lockScroll onClosed={onClosed} />);

      toggle('a');

      expect(root.style.overflow).toBe('hidden');

      toggle('a');

      await waitFor(() => expect(onClosed).toHaveBeenCalledTimes(1));
      await waitFor(() => expect(root.style.overflow).toBe(''));
    });

    it('keeps the page locked until the last locking layer closes, in any order', async () => {
      render(
        <>
          <Floating label="a" lockScroll />
          <Floating label="b" lockScroll />
        </>,
      );

      toggle('a');
      toggle('b');
      // The lower layer closes first.
      toggle('a');

      await waitFor(() => expect(isShown('a')).toBe(false));
      expect(root.style.overflow).toBe('hidden');

      toggle('b');

      await waitFor(() => expect(isShown('b')).toBe(false));
      await waitFor(() => expect(root.style.overflow).toBe(''));
    });

    it('gives back the overflow the page had', () => {
      root.style.overflow = 'clip';

      const unlock = lockDocumentScroll(document);

      expect(root.style.overflow).toBe('hidden');

      unlock();
      // A second call must not release a lock taken by another layer.
      const unlockOther = lockDocumentScroll(document);
      unlock();

      expect(root.style.overflow).toBe('hidden');

      unlockOther();

      expect(root.style.overflow).toBe('clip');
    });

    // The browser takes the overflow of the page from the body when the root has none: once the root is
    // hidden, that body would be a scroll container of its own.
    it('keeps the body from scrolling on its own when the overflow of the page is on it', () => {
      root.style.overflow = 'visible';
      body.style.overflow = 'scroll';

      const unlock = lockDocumentScroll(document);

      expect(root.style.overflow).toBe('hidden');
      expect(body.style.overflow).toBe('visible');

      unlock();

      expect(root.style.overflow).toBe('visible');
      expect(body.style.overflow).toBe('scroll');
    });

    it('gives back the overflow of one axis', () => {
      root.style.overflowX = 'clip';
      body.style.overflowX = 'hidden';

      lockDocumentScroll(document)();

      expect(root.style.overflowX).toBe('clip');
      expect(root.style.overflowY).toBe('');

      root.style.overflow = 'visible';

      lockDocumentScroll(document)();

      expect(body.style.overflowX).toBe('hidden');
      expect(body.style.overflowY).toBe('');
    });

    it('leaves alone the overflow that another library gave back to the body meanwhile', () => {
      root.style.overflow = 'visible';
      // The other library locks first, and lets go while the page is locked here.
      body.style.overflow = 'hidden';
      const unlock = lockDocumentScroll(document);
      body.style.overflow = '';

      expect(root.style.overflow).toBe('hidden');

      unlock();

      expect(body.style.overflow).toBe('');
    });

    describe('with a scrollbar', () => {
      const setScrollbar = (width: number) => {
        Object.defineProperty(root, 'clientWidth', {
          configurable: true,
          value: window.innerWidth - width,
        });
      };

      afterEach(() => {
        Reflect.deleteProperty(root, 'clientWidth');
        document.body.style.padding = '';
      });

      it('pads the body with the room of the scrollbar, and gives the padding back', () => {
        setScrollbar(15);
        document.body.style.paddingRight = '10px';

        const unlock = lockDocumentScroll(document);

        expect(document.body.style.paddingRight).toBe('25px');
        expect(root.style.getPropertyValue('--jarl-scrollbar-width')).toBe('15px');

        unlock();

        expect(document.body.style.paddingRight).toBe('10px');
        expect(root.style.getPropertyValue('--jarl-scrollbar-width')).toBe('');
      });

      it('pads the left side when the scrollbar is on the left', () => {
        setScrollbar(15);
        // The root moves into the room of the scrollbar once the page stops scrolling.
        const rect = vi
          .spyOn(root, 'getBoundingClientRect')
          .mockReturnValueOnce({ left: 15 } as DOMRect)
          .mockReturnValue({ left: 0 } as DOMRect);

        const unlock = lockDocumentScroll(document);

        expect(document.body.style.paddingLeft).toBe('15px');
        expect(document.body.style.paddingRight).toBe('');

        unlock();
        rect.mockRestore();

        expect(document.body.style.paddingLeft).toBe('');
      });

      it('adds the scrollbar to the padding of the stylesheets, once for nested locks', () => {
        setScrollbar(15);
        const style = document.createElement('style');
        style.textContent = 'body { padding-right: 2rem; }';
        document.head.append(style);
        root.style.setProperty('--jarl-scrollbar-width', '1px');

        const unlock = lockDocumentScroll(document);
        const unlockNested = lockDocumentScroll(document);

        expect(document.body.style.paddingRight).toBe('47px');

        unlockNested();

        expect(document.body.style.paddingRight).toBe('47px');

        unlock();
        style.remove();

        expect(document.body.style.paddingRight).toBe('');
        expect(root.style.getPropertyValue('--jarl-scrollbar-width')).toBe('1px');
        root.style.removeProperty('--jarl-scrollbar-width');
      });

      it('adds no padding when the page keeps the room of the scrollbar', () => {
        setScrollbar(15);
        root.style.setProperty('scrollbar-gutter', 'stable');

        const unlock = lockDocumentScroll(document);

        expect(document.body.style.paddingRight).toBe('');
        expect(root.style.getPropertyValue('--jarl-scrollbar-width')).toBe('');

        unlock();
      });

      it('adds no padding without a scrollbar', () => {
        setScrollbar(0);

        const unlock = lockDocumentScroll(document);

        expect(document.body.style.paddingRight).toBe('');
        expect(root.style.getPropertyValue('--jarl-scrollbar-width')).toBe('');

        unlock();
      });
    });

    it('unlocks the page when the element unmounts while open', () => {
      const { unmount } = render(<Floating label="a" lockScroll />);

      toggle('a');
      unmount();

      expect(root.style.overflow).toBe('');
    });
  });
});
