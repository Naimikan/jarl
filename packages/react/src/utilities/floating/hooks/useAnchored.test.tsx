import { act, fireEvent, render, screen } from '@testing-library/react';
import { createRef, type Ref, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest';

import { finishClosing, stubPopoverApi } from './popover.test-utils';
import { useAnchored } from './useAnchored';
import type { UseAnchoredProps } from '../types/Anchored.types';

stubPopoverApi();

let warn: MockInstance<typeof console.warn>;

beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  warn.mockRestore();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const Anchored = ({ label = 'a', ...props }: UseAnchoredProps & { label?: string }) => {
  const { getFloatingProps, getTriggerProps, setOpen } = useAnchored(props);
  const floatingProps = getFloatingProps();
  const triggerProps = getTriggerProps();

  return (
    <>
      <button type="button" {...triggerProps}>
        Trigger {label}
      </button>
      <div data-testid={label} {...floatingProps}>
        <button type="button">Inside {label}</button>
      </div>
      <button onClick={() => setOpen(true)} type="button">
        Open {label}
      </button>
      <button onClick={() => setOpen(false)} type="button">
        Close {label}
      </button>
    </>
  );
};

// Rendered only while it is open, so it leaves the document as soon as it closes.
const OnlyWhileOpen = (props: UseAnchoredProps) => {
  const { open, getFloatingProps, getTriggerProps } = useAnchored(props);

  return (
    <>
      <button type="button" {...getTriggerProps()}>
        Trigger a
      </button>
      {open ? <div data-testid="a" {...getFloatingProps()} /> : null}
    </>
  );
};

// Shows the props the hook returns: happy-dom drops the CSS properties it does not know.
const Probe = (props: UseAnchoredProps) => {
  const { getFloatingProps, getTriggerProps } = useAnchored(props);
  const floatingProps = getFloatingProps();
  const triggerProps = getTriggerProps();

  return (
    <output>
      {JSON.stringify({
        align: floatingProps['data-align'],
        anchor: triggerProps.style.anchorName,
        area: floatingProps.style.positionArea,
        position: floatingProps.style.positionAnchor,
        side: floatingProps['data-side'],
        style: floatingProps.style,
      })}
    </output>
  );
};

const WithOwnProps = ({
  onClick,
  triggerRef,
}: {
  onClick: (event: { preventDefault: () => void }) => void;
  triggerRef: Ref<HTMLElement>;
}) => {
  const { getFloatingProps, getTriggerProps } = useAnchored({ openOn: 'click' });

  return (
    <>
      <button
        type="button"
        {...getTriggerProps({ onClick, ref: triggerRef, style: { color: 'red' } })}
      >
        Trigger
      </button>
      <div data-testid="a" {...getFloatingProps()} />
    </>
  );
};

// A menu open from a click, and a tooltip whose trigger is outside the menu.
const MenuAndTooltip = () => {
  const menu = useAnchored({ defaultOpen: true, openOn: 'click' });
  const tooltip = useAnchored({ openOn: 'hover' });

  return (
    <>
      <div data-testid="menu" {...menu.getFloatingProps()} />
      <button type="button" {...tooltip.getTriggerProps()}>
        Tooltip trigger
      </button>
      <div data-testid="tooltip" {...tooltip.getFloatingProps()} />
    </>
  );
};

const ControlledOpen = (props: UseAnchoredProps) => <Anchored {...props} open />;

const Controlled = ({ onChange }: { onChange: (change: string) => void }) => {
  const [open, setOpen] = useState(false);

  return (
    <Anchored
      onOpenChange={(next, { reason }) => {
        onChange(`${next} ${reason}`);
        setOpen(next);
      }}
      open={open}
      openOn="click"
    />
  );
};

// Closed from its props, as a consumer's own close button does.
const ClosedFromProps = (props: UseAnchoredProps) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Anchored {...props} onOpenChange={setOpen} open={open} />
      <button onClick={() => setOpen(false)} type="button">
        Close from props
      </button>
    </>
  );
};

const AutoFocused = () => {
  const { getFloatingProps, getTriggerProps } = useAnchored({ openOn: 'focus' });

  return (
    <>
      {/* biome-ignore lint/a11y/noAutofocus: it takes focus before the hook knows its elements. */}
      <button autoFocus type="button" {...getTriggerProps()}>
        Trigger a
      </button>
      <div data-testid="a" {...getFloatingProps()} />
    </>
  );
};

const FocusedByParent = () => {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    ref.current?.querySelector('button')?.focus();
  }, []);

  return (
    <div ref={ref}>
      <Anchored openOn="focus" />
    </div>
  );
};

const WithPortal = () => {
  const { getFloatingProps, getTriggerProps } = useAnchored({ openOn: 'focus' });

  return (
    <>
      <button type="button" {...getTriggerProps()}>
        Trigger a
      </button>
      <div data-testid="a" {...getFloatingProps()}>
        {createPortal(<button type="button">In a portal</button>, document.body)}
      </div>
    </>
  );
};

// A tooltip and a popover on one button.
const SharedTrigger = () => {
  const popover = useAnchored({ openOn: 'click' });
  const tooltip = useAnchored({ openOn: ['hover', 'focus'] });
  const { anchorName } = tooltip.getTriggerProps(popover.getTriggerProps()).style;

  return (
    <output>
      {JSON.stringify({
        anchors: anchorName?.split(', '),
        popover: popover.getFloatingProps().style.positionAnchor,
        tooltip: tooltip.getFloatingProps().style.positionAnchor,
      })}
    </output>
  );
};

const trigger = (label = 'a') => screen.getByText(`Trigger ${label}`);
const floating = (label = 'a') => screen.getByTestId(label);
const state = (label = 'a') => floating(label).dataset.state;

const hover = (target: Element, pointerType = 'mouse') =>
  fireEvent.pointerEnter(target, { pointerType });
const unhover = (target: Element, pointerType = 'mouse') =>
  fireEvent.pointerLeave(target, { pointerType });

/** Returns a function that tells every observer whether what it observes is in view, last value last. */
const stubIntersectionObserver = () => {
  const callbacks = new Set<IntersectionObserverCallback>();

  vi.stubGlobal(
    'IntersectionObserver',
    class {
      callback: IntersectionObserverCallback;

      constructor(callback: IntersectionObserverCallback) {
        this.callback = callback;
      }

      observe() {
        callbacks.add(this.callback);
      }

      disconnect() {
        callbacks.delete(this.callback);
      }
    },
  );

  return (...inView: boolean[]) => {
    const boundingClientRect = new DOMRect(0, 0, 100, 20);
    const entries = inView.map(
      (isIntersecting) => ({ boundingClientRect, isIntersecting }) as IntersectionObserverEntry,
    );

    for (const callback of [...callbacks]) {
      callback(entries, {} as never);
    }
  };
};

describe('useAnchored', () => {
  describe('placement', () => {
    it.each([
      ['bottom', 'bottom', 'bottom', 'center'],
      ['top-start', 'top span-x-end', 'top', 'start'],
      ['right-end', 'right span-y-start', 'right', 'end'],
      ['left', 'left', 'left', 'center'],
    ] as const)('places %s at position-area: %s', (placement, area, side, align) => {
      render(<Probe placement={placement} />);

      const result = JSON.parse(screen.getByRole('status').textContent ?? '{}');

      expect(result.area).toBe(area);
      expect(result.side).toBe(side);
      expect(result.align).toBe(align);
      expect(result.anchor).toMatch(/^--jarl-anchor-[\w-]+$/);
      expect(result.position).toBe(result.anchor);
    });

    it('tries the other side unless flip is false, and can match the trigger width', () => {
      const { rerender } = render(<Probe flip matchTriggerWidth />);

      expect(JSON.parse(screen.getByRole('status').textContent ?? '{}').style).toMatchObject({
        boxSizing: 'border-box',
        positionTryFallbacks: 'flip-block, flip-inline, flip-block flip-inline',
        positionVisibility: 'anchors-visible',
        width: 'anchor-size(width)',
      });

      rerender(<Probe flip={false} matchTriggerWidth />);

      expect(JSON.parse(screen.getByRole('status').textContent ?? '{}').style).not.toHaveProperty(
        'positionTryFallbacks',
      );

      rerender(<Probe />);

      const { style } = JSON.parse(screen.getByRole('status').textContent ?? '{}');
      expect(style).not.toHaveProperty('boxSizing');
      expect(style).not.toHaveProperty('width');
    });

    it('measures the side and alignment the browser chose', () => {
      render(<Anchored />);

      vi.spyOn(trigger(), 'getBoundingClientRect').mockReturnValue(
        DOMRect.fromRect({ x: 100, y: 300, width: 80, height: 30 }),
      );

      const element = floating();

      // Flipped above the trigger, lined up with its left edge.
      Object.defineProperties(element, {
        offsetHeight: { value: 50 },
        offsetLeft: { value: 100 },
        offsetTop: { value: 240 },
        offsetWidth: { value: 120 },
      });

      fireEvent.click(screen.getByText('Open a'));

      expect(element.dataset.side).toBe('top');
      expect(element.dataset.align).toBe('start');
    });

    it('marks the element while the trigger is out of view', () => {
      const report = stubIntersectionObserver();

      render(<Anchored defaultOpen />);

      act(() => report(false));

      expect(floating().hasAttribute('data-anchor-hidden')).toBe(true);

      act(() => report(true));

      expect(floating().hasAttribute('data-anchor-hidden')).toBe(false);
    });

    it('follows the last of the changes that come together', () => {
      const report = stubIntersectionObserver();

      render(<Anchored defaultOpen />);
      act(() => report(false));
      expect(floating().style.visibility).toBe('hidden');

      act(() => report(false, true));
      expect(floating().style.visibility).toBe('');
      expect(floating().hasAttribute('data-anchor-hidden')).toBe(false);
    });

    it('closes when the trigger and the element leave the view with focus inside, and focuses the trigger without scrolling', async () => {
      const report = stubIntersectionObserver();
      const onOpenChange = vi.fn();

      render(<Anchored defaultOpen onOpenChange={onOpenChange} />);

      screen.getByText('Inside a').focus();
      const focusTrigger = vi.spyOn(trigger(), 'focus');
      act(() => report(false));

      expect(onOpenChange).toHaveBeenLastCalledWith(false, { reason: 'anchor-hidden' });
      // The trigger is out of view: scrolling back to it would undo the user's scroll.
      expect(focusTrigger).toHaveBeenCalledWith({ preventScroll: true });
      expect(state()).toBe('closed');
      expect(document.activeElement).toBe(trigger());

      await finishClosing();
    });
  });

  it('closes an element that is only rendered while it is open', async () => {
    const onClosed = vi.fn();

    render(<OnlyWhileOpen onClosed={onClosed} openOn="click" />);

    const trigger = screen.getByText('Trigger a');

    await act(async () => fireEvent.click(trigger));

    expect(screen.getByTestId('a').matches(':popover-open')).toBe(true);

    await act(async () => fireEvent.click(trigger));

    expect(screen.queryByTestId('a')).toBeNull();
    expect(onClosed).toHaveBeenCalledTimes(1);
  });

  // The browser sends no `pointerleave` from an element that leaves the document.
  it('opens again after an element that is only rendered while open closes under the pointer', async () => {
    render(<OnlyWhileOpen openOn={['hover', 'focus']} />);

    const trigger = screen.getByText('Trigger a');

    await act(async () => fireEvent.pointerEnter(trigger, { pointerType: 'mouse' }));
    fireEvent.pointerLeave(trigger, { pointerType: 'mouse' });
    fireEvent.pointerEnter(screen.getByTestId('a'), { pointerType: 'mouse' });
    await act(async () => fireEvent.keyDown(document.body, { key: 'Escape' }));

    expect(screen.queryByTestId('a')).toBeNull();

    await act(async () => trigger.focus());

    expect(screen.getByTestId('a').dataset.state).toBe('open');
  });

  it('closes when the trigger and the element leave the view with focus inside, in a shadow root', () => {
    const report = stubIntersectionObserver();

    const host = document.createElement('div');
    const shadow = host.attachShadow({ mode: 'open' });
    const onOpenChange = vi.fn();

    document.body.append(host);
    const { unmount } = render(
      createPortal(<Anchored defaultOpen onOpenChange={onOpenChange} />, shadow),
    );

    act(() => shadow.querySelector<HTMLElement>('[data-testid="a"] button')?.focus());
    act(() => report(false));

    expect(onOpenChange).toHaveBeenLastCalledWith(false, { reason: 'anchor-hidden' });

    unmount();
    host.remove();
  });

  describe('opening from the trigger', () => {
    it('does nothing on the trigger without openOn', () => {
      render(<Anchored />);

      fireEvent.click(trigger());
      hover(trigger());
      fireEvent.focus(trigger());

      expect(state()).toBe('closed');
    });

    it('toggles on click, with the reason', async () => {
      const onOpenChange = vi.fn();

      render(<Anchored onOpenChange={onOpenChange} openOn="click" />);

      fireEvent.click(trigger());

      expect(state()).toBe('open');
      expect(onOpenChange).toHaveBeenLastCalledWith(
        true,
        expect.objectContaining({ reason: 'click' }),
      );

      fireEvent.click(trigger());

      expect(state()).toBe('closed');

      await finishClosing();
    });

    it('opens on hover after the delay and closes after the pointer leaves', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

      render(<Anchored delay={{ open: 300 }} openOn="hover" />);

      hover(trigger());
      act(() => vi.advanceTimersByTime(299));

      expect(state()).toBe('closed');

      act(() => vi.advanceTimersByTime(1));

      expect(state()).toBe('open');

      unhover(trigger());
      act(() => vi.advanceTimersByTime(99));

      expect(state()).toBe('open');

      act(() => vi.advanceTimersByTime(1));

      expect(state()).toBe('closed');

      await finishClosing();
    });

    it('stays open while the pointer crosses from the trigger to the element', () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

      render(<Anchored openOn="hover" />);

      hover(trigger());
      unhover(trigger());
      hover(floating());
      act(() => vi.advanceTimersByTime(500));

      expect(state()).toBe('open');
    });

    it('opens on focus right away, whatever the delay', () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

      render(<Anchored delay={300} openOn={['hover', 'focus']} />);

      fireEvent.focus(trigger());

      expect(state()).toBe('open');
    });

    it('warns in development when only hover opens it', () => {
      const { rerender } = render(<Anchored openOn={['hover', 'focus']} />);

      expect(warn).not.toHaveBeenCalled();

      rerender(<Anchored openOn="hover" />);

      expect(warn).toHaveBeenCalledWith(expect.stringContaining("openOn: 'hover' alone"));
    });

    it('does not open on a touch hover', () => {
      render(<Anchored openOn="hover" />);

      hover(trigger(), 'touch');

      expect(state()).toBe('closed');
    });

    it('opens on focus and closes when focus leaves the trigger and the element', async () => {
      render(
        <>
          <Anchored openOn="focus" />
          <button type="button">Elsewhere</button>
        </>,
      );

      fireEvent.focus(trigger());

      expect(state()).toBe('open');

      // Into the element: it stays open.
      fireEvent.blur(trigger(), { relatedTarget: screen.getByText('Inside a') });

      expect(state()).toBe('open');

      fireEvent.blur(screen.getByText('Inside a'), {
        relatedTarget: screen.getByText('Elsewhere'),
      });

      expect(state()).toBe('closed');

      await finishClosing();
    });

    it('stays closed after Escape until the pointer leaves', () => {
      render(<Anchored openOn="hover" />);

      hover(trigger());

      expect(state()).toBe('open');

      fireEvent.keyDown(document.body, { key: 'Escape' });

      expect(state()).toBe('closed');

      // Still on the trigger: moving inside it does not open it again.
      hover(trigger());

      expect(state()).toBe('closed');

      unhover(trigger());
      hover(trigger());

      expect(state()).toBe('open');
    });

    it('keeps an element open on hover open when it is clicked', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

      render(<Anchored openOn={['click', 'hover']} />);

      hover(trigger());
      fireEvent.click(trigger());
      unhover(trigger());
      act(() => vi.advanceTimersByTime(500));

      expect(state()).toBe('open');

      fireEvent.click(trigger());

      expect(state()).toBe('closed');

      await finishClosing();
    });

    it('stays open when a press focuses the trigger and then clicks it', () => {
      render(<Anchored openOn={['click', 'focus']} />);

      fireEvent.focus(trigger());
      fireEvent.click(trigger());

      expect(state()).toBe('open');
    });

    it('keeps an element opened by click open when the pointer leaves', () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

      render(<Anchored openOn={['click', 'hover']} />);

      fireEvent.click(trigger());
      hover(trigger());
      unhover(trigger());
      act(() => vi.advanceTimersByTime(500));

      expect(state()).toBe('open');
    });

    it.each(['Close a', 'Close from props'])(
      'stays closed when focus goes back to the trigger, with "%s"',
      async (close) => {
        render(<ClosedFromProps initialFocus="first" openOn={['click', 'focus']} />);

        act(() => trigger().focus());

        expect(state()).toBe('open');
        expect(document.activeElement).toBe(screen.getByText('Inside a'));

        await act(async () => fireEvent.click(screen.getByText(close)));

        expect(document.activeElement).toBe(trigger());
        expect(state()).toBe('closed');

        // Once focus has left the trigger, it opens again.
        act(() => trigger().blur());
        act(() => trigger().focus());

        expect(state()).toBe('open');
      },
    );

    it('stays open while the focus is inside, after the pointer leaves', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

      render(<Anchored openOn={['hover', 'focus']} />);

      hover(trigger());
      act(() => screen.getByText('Inside a').focus());
      unhover(trigger());
      act(() => vi.advanceTimersByTime(500));

      expect(state()).toBe('open');

      act(() => screen.getByText('Inside a').blur());

      expect(state()).toBe('closed');

      await finishClosing();
    });

    it('opens when the trigger takes focus as it mounts', () => {
      render(<AutoFocused />);

      expect(document.activeElement).toBe(trigger());
      expect(state()).toBe('open');
    });

    // On a real Tab or press, the element closes after the blur and before the next focus, with the
    // focus on the body: giving it back to the trigger then would undo the move.
    it.each(['Trigger a', 'Inside a'])('lets the focus go when it leaves "%s"', async (from) => {
      render(<Anchored openOn="focus" />);

      act(() => trigger().focus());
      act(() => screen.getByText(from).focus());
      act(() => screen.getByText(from).blur());

      expect(state()).toBe('closed');
      expect(document.activeElement).toBe(document.body);

      await finishClosing();
    });

    it('gives focus back when the window loses it, with the focus still inside', async () => {
      render(<Anchored openOn="focus" />);

      act(() => trigger().focus());
      act(() => screen.getByText('Inside a').focus());
      fireEvent.blur(screen.getByText('Inside a'));

      expect(state()).toBe('closed');
      expect(document.activeElement).toBe(trigger());

      await finishClosing();
    });

    it('opens on a click after Escape, while the focus is still on the trigger', () => {
      render(<Anchored openOn={['click', 'focus']} />);

      act(() => trigger().focus());
      fireEvent.keyDown(trigger(), { key: 'Escape' });

      expect(state()).toBe('closed');

      fireEvent.click(trigger());

      expect(state()).toBe('open');
    });

    it('opens when a parent focuses the trigger as it mounts', () => {
      render(<FocusedByParent />);

      expect(document.activeElement).toBe(trigger());
      expect(state()).toBe('open');
    });

    it('stays pinned by a click when setOpen asks to open it again', () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

      render(<Anchored openOn={['click', 'hover']} />);

      hover(trigger());
      fireEvent.click(trigger());
      fireEvent.click(screen.getByText('Open a'));
      unhover(trigger());
      act(() => vi.advanceTimersByTime(500));

      expect(state()).toBe('open');
    });

    it('does not count focus in a portal rendered inside the element', () => {
      render(<WithPortal />);

      act(() => screen.getByText('In a portal').focus());

      expect(state()).toBe('closed');
    });

    it('opens on hover again after a click opened it and disabled closed it', () => {
      const { rerender } = render(<Anchored openOn={['click', 'hover']} />);

      fireEvent.click(trigger());
      rerender(<Anchored disabled openOn={['click', 'hover']} />);

      expect(state()).toBe('closed');

      rerender(<Anchored openOn={['click', 'hover']} />);
      hover(trigger());

      expect(state()).toBe('open');
    });

    it('opens on hover again after a click opened it and its props closed it', () => {
      render(<ClosedFromProps openOn={['click', 'hover']} />);

      fireEvent.click(trigger());
      fireEvent.click(screen.getByText('Close from props'));

      expect(state()).toBe('closed');

      hover(trigger());

      expect(state()).toBe('open');
    });

    it('still asks to open on hover after a controlled element declined a click', () => {
      const onOpenChange = vi.fn();

      render(<Anchored onOpenChange={onOpenChange} open={false} openOn={['click', 'hover']} />);

      fireEvent.click(trigger());
      onOpenChange.mockClear();
      hover(trigger());

      expect(onOpenChange).toHaveBeenCalledWith(true, expect.objectContaining({ reason: 'hover' }));
    });

    it('calls the latest onOpenChange after the delay', () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      const first = vi.fn();
      const latest = vi.fn();
      const { rerender } = render(<Anchored delay={300} onOpenChange={first} openOn="hover" />);

      hover(trigger());
      rerender(<Anchored delay={300} onOpenChange={latest} openOn="hover" />);
      act(() => vi.advanceTimersByTime(300));

      expect(first).not.toHaveBeenCalled();
      expect(latest).toHaveBeenCalledTimes(1);
    });

    it('does not ask to open after the delay when its props already opened it', () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      const onOpenChange = vi.fn();
      const props = { delay: 300, onOpenChange, openOn: 'hover' } as const;
      const { rerender } = render(<Anchored {...props} open={false} />);

      hover(trigger());
      rerender(<Anchored {...props} open />);
      act(() => vi.advanceTimersByTime(300));

      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it('asks to close once when focus leaves, with closeOnFocusOut too', async () => {
      const onOpenChange = vi.fn();

      render(<Anchored closeOnFocusOut onOpenChange={onOpenChange} openOn="focus" />);

      act(() => trigger().focus());
      onOpenChange.mockClear();
      act(() => screen.getByText('Open a').focus());

      expect(onOpenChange).toHaveBeenCalledTimes(1);
      expect(state()).toBe('closed');

      await finishClosing();
    });
  });

  it('keeps the anchor name of another hook on the same trigger', () => {
    render(<SharedTrigger />);

    const { anchors, popover, tooltip } = JSON.parse(screen.getByRole('status').textContent);

    expect(popover).not.toBe(tooltip);
    expect(anchors).toEqual([popover, tooltip]);
  });

  it('runs your handlers first, merges your style and sets your ref', () => {
    const triggerRef = createRef<HTMLElement>();
    const onClick = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());

    render(<WithOwnProps onClick={onClick} triggerRef={triggerRef} />);

    const button = screen.getByText('Trigger');

    expect(triggerRef.current).toBe(button);
    expect(button.style.color).toBe('red');

    // The handler called preventDefault: the hook's does not run.
    fireEvent.click(button);

    expect(onClick).toHaveBeenCalledOnce();
    expect(floating().dataset.state).toBe('closed');
  });

  it('lets a press outside go past a tooltip open on hover', async () => {
    render(<MenuAndTooltip />);

    hover(screen.getByText('Tooltip trigger'));

    expect(screen.getByTestId('tooltip').dataset.state).toBe('open');

    fireEvent.pointerDown(screen.getByText('Tooltip trigger'), { pointerType: 'mouse' });
    fireEvent.pointerUp(screen.getByText('Tooltip trigger'), { pointerType: 'mouse' });

    expect(screen.getByTestId('menu').dataset.state).toBe('closed');

    await finishClosing();
  });

  it('keeps the measured side while the exit animation runs', async () => {
    let finish = () => {};
    const finished = new Promise<void>((resolve) => {
      finish = resolve;
    });

    HTMLElement.prototype.getAnimations = () =>
      [{ effect: null, finished }] as unknown as Animation[];

    try {
      render(<Anchored />);

      vi.spyOn(trigger(), 'getBoundingClientRect').mockReturnValue(
        DOMRect.fromRect({ x: 100, y: 300, width: 80, height: 30 }),
      );
      Object.defineProperties(floating(), {
        offsetHeight: { value: 50 },
        offsetLeft: { value: 100 },
        offsetTop: { value: 240 },
        offsetWidth: { value: 120 },
      });

      fireEvent.click(screen.getByText('Open a'));

      expect(floating().dataset.side).toBe('top');

      fireEvent.keyDown(document.body, { key: 'Escape' });

      expect(floating().hasAttribute('data-ending-style')).toBe(true);
      expect(floating().dataset.side).toBe('top');

      await act(async () => {
        finish();
        await finished;
      });

      expect(floating().dataset.side).toBe('bottom');
    } finally {
      Reflect.deleteProperty(HTMLElement.prototype, 'getAnimations');
    }
  });

  it('closes a tooltip on Escape while another popover has the focus', async () => {
    render(<Anchored openOn="hover" />);
    hover(trigger());

    const popover = document.createElement('div');
    const button = document.createElement('button');

    popover.popover = 'auto';
    popover.append(button);
    document.body.append(popover);
    popover.showPopover();

    try {
      fireEvent.keyDown(button, { key: 'Escape' });

      expect(state()).toBe('closed');
    } finally {
      popover.remove();
    }

    await finishClosing();
  });

  it('passes a closeOnOutsidePress function on to the stack', () => {
    render(<Anchored closeOnOutsidePress={() => false} defaultOpen />);

    fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
    fireEvent.pointerUp(document.body, { pointerType: 'mouse' });

    expect(state()).toBe('open');
  });

  describe('disabled', () => {
    it('does not open from the trigger', () => {
      render(<Anchored disabled openOn={['click', 'hover', 'focus']} />);

      fireEvent.click(trigger());
      hover(trigger());
      fireEvent.focus(trigger());

      expect(state()).toBe('closed');
    });

    it('still opens with setOpen, and stays open when controlled', () => {
      render(<Anchored disabled openOn="click" />);

      fireEvent.click(screen.getByText('Open a'));

      expect(state()).toBe('open');
    });

    it('leaves a controlled element as it is', () => {
      const { rerender } = render(<ControlledOpen openOn="click" />);

      rerender(<ControlledOpen disabled openOn="click" />);

      expect(state()).toBe('open');
    });

    it('drops an opening that waits for its delay', () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

      const { rerender } = render(<Anchored delay={300} openOn="hover" />);

      hover(trigger());
      rerender(<Anchored delay={300} disabled openOn="hover" />);
      act(() => vi.advanceTimersByTime(500));

      expect(state()).toBe('closed');
    });

    it('closes an open element', async () => {
      const { rerender } = render(<Anchored defaultOpen openOn="click" />);

      expect(state()).toBe('open');

      rerender(<Anchored defaultOpen disabled openOn="click" />);

      expect(state()).toBe('closed');

      rerender(<Anchored defaultOpen openOn="click" />);

      expect(state()).toBe('closed');

      await finishClosing();
    });
  });

  it('can be controlled, with the reason of each change', () => {
    const reasons: string[] = [];

    render(<Controlled onChange={(change) => reasons.push(change)} />);

    fireEvent.click(trigger());
    fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
    fireEvent.pointerUp(document.body, { pointerType: 'mouse' });
    fireEvent.click(screen.getByText('Open a'));

    expect(reasons).toEqual(['true click', 'false outside-press', 'true programmatic']);
  });
});

describe('useAnchored mounted open', () => {
  it('moves the focus in with `open`', async () => {
    await act(async () => render(<Anchored initialFocus="first" open />));

    expect(document.activeElement).toBe(screen.getByText('Inside a'));
  });

  it('does not move the focus with `defaultOpen`', async () => {
    await act(async () => render(<Anchored defaultOpen initialFocus="first" />));

    expect(document.activeElement).toBe(document.body);
  });
});
