import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createRef, type Ref, useRef, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { lockDocumentScroll } from '../helpers/layerStack';
import { useFloating, useFloatingInternal } from './useFloating';
import type { UseFloatingProps } from '../types/Floating.types';

// happy-dom has no Popover API: keep the shown state on the element, as the browser does.
const shown = new WeakSet<Element>();
const originalMatches = Element.prototype.matches;

beforeEach(() => {
  HTMLElement.prototype.showPopover = function showPopover() {
    shown.add(this);
  };
  HTMLElement.prototype.hidePopover = function hidePopover() {
    shown.delete(this);
  };
  Element.prototype.matches = function matches(this: Element, selector: string) {
    return selector === ':popover-open' ? shown.has(this) : originalMatches.call(this, selector);
  } as typeof originalMatches;
});

afterEach(() => {
  Element.prototype.matches = originalMatches;
  Reflect.deleteProperty(HTMLElement.prototype, 'showPopover');
  Reflect.deleteProperty(HTMLElement.prototype, 'hidePopover');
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

const isShown = (label: string) => shown.has(screen.getByTestId(label));

const toggle = (label: string) => fireEvent.click(screen.getByText(`Toggle ${label}`));

const pressOutside = (target: Element = document.body, pointerType = 'mouse') =>
  fireEvent.pointerDown(target, { pointerType });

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

    it('closes only the last opened on Escape, one per key press', () => {
      openBoth();

      fireEvent.keyDown(document.body, { key: 'Escape' });

      expect(screen.getByTestId('b').dataset.state).toBe('closed');
      expect(screen.getByTestId('a').dataset.state).toBe('open');

      fireEvent.keyDown(document.body, { key: 'Escape' });

      expect(screen.getByTestId('a').dataset.state).toBe('closed');
    });

    it('closes only the last opened on a press outside, one per press', () => {
      openBoth();

      pressOutside();

      expect(screen.getByTestId('b').dataset.state).toBe('closed');
      expect(screen.getByTestId('a').dataset.state).toBe('open');

      pressOutside();

      expect(screen.getByTestId('a').dataset.state).toBe('closed');
    });

    it('treats a press inside an element below as outside the one on top', () => {
      openBoth();

      pressOutside(screen.getByText('Inside a'));

      expect(screen.getByTestId('b').dataset.state).toBe('closed');
      expect(screen.getByTestId('a').dataset.state).toBe('open');
    });

    it('closes on a press of its trigger without opening again', () => {
      render(<Floating defaultOpen label="a" />);

      const trigger = screen.getByText('Toggle a');

      pressOutside(trigger);
      fireEvent.click(trigger);

      expect(screen.getByTestId('a').dataset.state).toBe('closed');
    });

    it('ignores Escape while an IME is composing text', () => {
      render(<Floating defaultOpen label="a" />);

      fireEvent.keyDown(document.body, { isComposing: true, key: 'Escape' });

      expect(screen.getByTestId('a').dataset.state).toBe('open');
    });

    it('closes the elements inside one that closes', () => {
      const onChildOpenChange = vi.fn();

      render(<ParentAndChild onChildOpenChange={onChildOpenChange} />);

      fireEvent.click(screen.getByText('Open parent'));
      fireEvent.click(screen.getByText('Open child'));
      // A click, with no press before it: as with the keyboard.
      fireEvent.click(screen.getByText('Close parent'));

      expect(screen.getByTestId('child').dataset.state).toBe('closed');
      expect(onChildOpenChange).toHaveBeenLastCalledWith(false, { reason: 'parent-close' });
    });

    it('leaves open the elements on top that are not inside the one that closes', () => {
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

    it('closes a transient element and the one below on a press outside both', () => {
      render(<MenuAndTooltip />);

      fireEvent.pointerDown(document.body, { pointerType: 'mouse' });

      expect(screen.getByTestId('tooltip').dataset.state).toBe('closed');
      expect(screen.getByTestId('menu').dataset.state).toBe('closed');
    });

    it('closes the element below a transient one on a press of the transient trigger', () => {
      render(<MenuAndTooltip />);

      fireEvent.pointerDown(screen.getByText('Tooltip trigger'), { pointerType: 'mouse' });

      expect(screen.getByTestId('tooltip').dataset.state).toBe('open');
      expect(screen.getByTestId('menu').dataset.state).toBe('closed');
    });

    it('keeps the element open on a press inside it', () => {
      openBoth();

      pressOutside(screen.getByText('Inside b'));

      expect(screen.getByTestId('b').dataset.state).toBe('open');
    });

    it('decides a touch press on click, so a scroll does not close anything', () => {
      openBoth();

      pressOutside(document.body, 'touch');

      expect(screen.getByTestId('b').dataset.state).toBe('open');

      fireEvent.click(document.body);

      expect(screen.getByTestId('b').dataset.state).toBe('closed');
      expect(screen.getByTestId('a').dataset.state).toBe('open');
    });

    it('passes the reason and the event to onOpenChange', () => {
      const onOpenChange = vi.fn();

      render(<Floating defaultOpen label="a" onOpenChange={onOpenChange} />);
      fireEvent.keyDown(document.body, { key: 'Escape' });

      expect(onOpenChange).toHaveBeenCalledWith(false, {
        reason: 'escape',
        event: expect.any(KeyboardEvent),
      });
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

    it('shares the stack with other copies of Jarl on the page', () => {
      render(<Floating defaultOpen label="a" />);

      // Another copy of Jarl opens a layer of its own on top, through the shared registry.
      const registry = (globalThis as Record<symbol, { layers: unknown[] }>)[
        Symbol.for('jarl.layers.v1')
      ];
      const dismiss = vi.fn();

      registry?.layers.push({ contains: () => false, dismiss, isDismissable: () => true });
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

  describe('scroll lock', () => {
    const root = document.documentElement;

    afterEach(() => {
      root.style.overflow = '';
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
      expect(root.style.overflow).toBe('');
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
      expect(root.style.overflow).toBe('');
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

    it('unlocks the page when the element unmounts while open', () => {
      const { unmount } = render(<Floating label="a" lockScroll />);

      toggle('a');
      unmount();

      expect(root.style.overflow).toBe('');
    });
  });
});
