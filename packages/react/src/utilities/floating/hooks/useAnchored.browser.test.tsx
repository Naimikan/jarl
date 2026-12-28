import { render } from '@testing-library/react';
import { type CSSProperties, type ReactNode, useRef } from 'react';
import { createPortal } from 'react-dom';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { cdp, page, server, userEvent } from 'vitest/browser';

import { centerOf, HAS_TOUCH, tapAt } from '@/__tests__/input.test-utils';

import { useAnchored } from './useAnchored';
import type { AnchoredPlacement, UseAnchoredProps } from '../types/Anchored.types';

interface PanelProps extends UseAnchoredProps {
  children?: ReactNode;
  style?: CSSProperties;
  /** Another key renders another trigger. */
  triggerKey?: string;
  /** Where the trigger is in the window. */
  triggerStyle?: CSSProperties;
}

const EXIT = '[data-ending-style] { opacity: 0; transition: opacity 5s; }';

const MIDDLE: CSSProperties = { left: 300, position: 'fixed', top: 250 };

// Sizes with no scroll nor rounding: the trigger is 200x100 and the panel 80x40.
const Panel = ({ children, style, triggerKey, triggerStyle = MIDDLE, ...options }: PanelProps) => {
  const { getFloatingProps, getTriggerProps } = useAnchored(options);
  const box: CSSProperties = { border: 0, boxSizing: 'border-box', margin: 0, padding: 0 };

  return (
    <>
      <button
        key={triggerKey}
        type="button"
        {...getTriggerProps({ style: { ...box, height: 100, width: 200, ...triggerStyle } })}
      >
        Trigger
      </button>
      <div
        {...getFloatingProps({
          style: { ...box, height: 40, overflow: 'visible', width: 80, ...style },
        })}
        data-testid="panel"
      >
        {children}
      </div>
    </>
  );
};

const Option = ({ name, ...options }: UseAnchoredProps & { name: string }) => {
  const { getFloatingProps, getTriggerProps } = useAnchored(options);

  return (
    <>
      <input {...getTriggerProps({ 'aria-label': name, name: 'plan', type: 'radio' })} />
      <div {...getFloatingProps()}>{`About ${name}`}</div>
    </>
  );
};

/** Each option opens its own element. */
const Options = (props: UseAnchoredProps) => (
  <fieldset>
    {['Free', 'Pro', 'Team'].map((name) => (
      <Option {...props} key={name} name={name} />
    ))}
  </fieldset>
);

/** A menu button, which the arrow keys open too. */
const Clicked = () => {
  const { getFloatingProps, getTriggerProps } = useAnchored({ openOn: ['click', 'focus'] });

  return (
    <>
      <button
        type="button"
        {...getTriggerProps({
          onKeyDown: (event) => event.key === 'ArrowDown' && event.currentTarget.click(),
        })}
      >
        Actions
      </button>
      <div {...getFloatingProps()}>Items</div>
    </>
  );
};

interface LogEvent {
  entry: { text: string };
}

// Its type comes from the provider, which would bring the Node types into `src`.
interface LogSession {
  off: (event: 'Log.entryAdded', listener: (event: LogEvent) => void) => void;
  on: (event: 'Log.entryAdded', listener: (event: LogEvent) => void) => void;
  send: (method: 'Log.disable' | 'Log.enable') => Promise<unknown>;
}

const Inner = () => {
  const inner = useAnchored({ openOn: ['hover', 'focus'] });

  return (
    <>
      <button type="button" {...inner.getTriggerProps()}>
        Inner trigger
      </button>
      <div {...inner.getFloatingProps()} data-testid="inner">
        Inner
      </div>
    </>
  );
};

const RefOutside = () => {
  const ref = useRef<HTMLDivElement>(null);
  const { getFloatingProps, getTriggerProps } = useAnchored({ openOn: 'click' });

  return (
    <>
      <button type="button" {...getTriggerProps()}>
        Trigger
      </button>
      <div {...getFloatingProps()} data-testid="panel" id="menu" ref={ref} />
    </>
  );
};

interface PortaledProps extends UseAnchoredProps {
  children?: ReactNode;
  name: string;
}

/** Opened from where it is rendered, but at the end of the body. */
const Portaled = ({ children, name, ...options }: PortaledProps) => {
  const portaled = useAnchored({ openOn: 'click', ...options });

  return (
    <>
      <button type="button" {...portaled.getTriggerProps()}>
        Open {name}
      </button>
      {createPortal(
        <div
          {...portaled.getFloatingProps({ style: { positionVisibility: 'always' } })}
          data-testid={name}
        >
          {name}
          {children}
        </div>,
        document.body,
      )}
    </>
  );
};

/** Both hooks in one component, so their effects run in the order of the hooks. */
const Both = () => {
  const outer = useAnchored({ openOn: 'click', placement: 'top' });
  const inner = useAnchored({ openOn: 'click' });

  return (
    <>
      <style>{EXIT}</style>
      <button type="button" {...outer.getTriggerProps({ style: { marginTop: 60 } })}>
        Trigger
      </button>
      <div
        {...outer.getFloatingProps({ style: { positionVisibility: 'always' } })}
        data-testid="panel"
      >
        <button type="button" {...inner.getTriggerProps()}>
          Open inner
        </button>
      </div>
      {createPortal(
        <div
          {...inner.getFloatingProps({ style: { positionVisibility: 'always' } })}
          data-testid="inner"
        >
          Inner
        </div>,
        document.body,
      )}
      <button
        onClick={() => {
          outer.setOpen(false);
          inner.setOpen(false);
        }}
        type="button"
      >
        Close both
      </button>
    </>
  );
};

const Tall = () => {
  const tall = useAnchored({ initialFocus: 'first', openOn: 'click' });

  return (
    <>
      <button type="button" {...tall.getTriggerProps()}>
        Open tall
      </button>
      <div {...tall.getFloatingProps({ style: { height: 400 } })} data-testid="tall">
        <button type="button">Inside</button>
      </div>
    </>
  );
};

const trigger = () => page.getByRole('button', { name: 'Trigger' }).element();
const panel = () => page.getByTestId('panel').element() as HTMLElement;
const isShown = () => panel().matches(':popover-open');
const expectShown = () => vi.waitFor(() => expect(isShown()).toBe(true));
const expectHidden = () => vi.waitFor(() => expect(isShown()).toBe(false));
const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time));
const movePointer = (x: number, y: number) => userEvent.pointer({ coords: { x, y } });

/** Its top left corner, and where the hook says it is. */
const position = () => {
  const { left, top } = panel().getBoundingClientRect();
  const { align, side } = panel().dataset;

  return { align, left: Math.round(left), side, top: Math.round(top) };
};

describe('useAnchored in a browser', () => {
  // Chromium warns outside the page's own `console`, so only its protocol sees it.
  it.runIf(server.browser === 'chromium')('opens without a deprecation warning', async () => {
    const warnings: string[] = [];
    const session = cdp() as unknown as LogSession;
    const onEntry = ({ entry }: LogEvent) => {
      if (entry.text.includes('deprecated')) {
        warnings.push(entry.text);
      }
    };

    session.on('Log.entryAdded', onEntry);
    await session.send('Log.enable');
    onTestFinished(async () => {
      session.off('Log.entryAdded', onEntry);
      await session.send('Log.disable');
    });

    render(<Panel defaultOpen matchTriggerWidth />);
    await expectShown();
    await wait(100);

    expect(warnings).toEqual([]);
  });

  describe('the placement', () => {
    it.each<[AnchoredPlacement, left: number, top: number]>([
      ['top', 360, 210],
      ['top-start', 300, 210],
      ['top-end', 420, 210],
      ['right', 500, 280],
      ['right-start', 500, 250],
      ['right-end', 500, 310],
      ['bottom', 360, 350],
      ['bottom-start', 300, 350],
      ['bottom-end', 420, 350],
      ['left', 220, 280],
      ['left-start', 220, 250],
      ['left-end', 220, 310],
    ])('puts it next to the trigger: %s', async (placement, left, top) => {
      const [side, align = 'center'] = placement.split('-');

      render(<Panel defaultOpen placement={placement} />);

      await vi.waitFor(() => expect(position()).toEqual({ align, left, side, top }));
    });

    it('lines up with the start of the trigger in a right-to-left page', async () => {
      document.documentElement.dir = 'rtl';
      onTestFinished(() => document.documentElement.removeAttribute('dir'));
      render(<Panel defaultOpen placement="bottom-start" />);

      await vi.waitFor(() =>
        expect(position()).toEqual({ align: 'start', left: 420, side: 'bottom', top: 350 }),
      );
    });

    // Firefox misplaces every `position-area` there: https://bugzilla.mozilla.org/show_bug.cgi?id=2019601
    it
      .skipIf(server.browser === 'firefox')
      .each<['ltr' | 'rtl', page: 'ltr' | 'rtl', AnchoredPlacement, left: number]>([
        ['rtl', 'ltr', 'bottom-start', 420],
        ['rtl', 'ltr', 'bottom-end', 300],
        ['ltr', 'rtl', 'bottom-start', 300],
        ['ltr', 'rtl', 'bottom-end', 420],
      ])(
      'follows the direction of its %s section in a %s page: %s',
      async (dir, root, placement, left) => {
        document.documentElement.dir = root;
        onTestFinished(() => document.documentElement.removeAttribute('dir'));
        render(
          <div dir={dir}>
            <Panel defaultOpen placement={placement} />
          </div>,
        );

        const align = placement.split('-')[1];
        await vi.waitFor(() =>
          expect(position()).toEqual({ align, left, side: 'bottom', top: 350 }),
        );
      },
    );

    it('follows the writing mode of a vertical page', async () => {
      document.documentElement.style.writingMode = 'vertical-rl';
      onTestFinished(() => {
        document.documentElement.style.writingMode = '';
      });
      render(<Panel defaultOpen placement="bottom-start" />);

      await vi.waitFor(() => expect(position()).toMatchObject({ left: 420, top: 350 }));
    });

    it.each<[string, AnchoredPlacement, CSSProperties, object]>([
      ['bottom', 'bottom', { left: 300, top: 500 }, { align: 'center', side: 'top', top: 460 }],
      ['top', 'top', { left: 300, top: 0 }, { align: 'center', side: 'bottom', top: 100 }],
      ['right', 'right', { left: 600, top: 250 }, { align: 'center', left: 520, side: 'left' }],
      ['left', 'left', { left: 0, top: 250 }, { align: 'center', left: 200, side: 'right' }],
    ])(
      'moves to the other side at the %s of the window',
      async (_edge, placement, at, expected) => {
        render(
          <Panel defaultOpen placement={placement} triggerStyle={{ ...at, position: 'fixed' }} />,
        );

        await vi.waitFor(() => expect(position()).toMatchObject(expected));
      },
    );

    it('lines up with the other edge when it does not fit', async () => {
      render(
        <Panel
          defaultOpen
          placement="bottom-start"
          style={{ width: 250 }}
          triggerStyle={{ left: 590, position: 'fixed', top: 250 }}
        />,
      );

      await vi.waitFor(() =>
        expect(position()).toEqual({ align: 'end', left: 540, side: 'bottom', top: 350 }),
      );
    });

    it('stays on its side with flip={false}', async () => {
      render(
        <Panel
          defaultOpen
          flip={false}
          triggerStyle={{ left: 300, position: 'fixed', top: 480 }}
        />,
      );

      await wait(100);
      expect(position().side).toBe('bottom');
      expect(position().top).toBeGreaterThan(480);
    });

    it('is as wide as the trigger with matchTriggerWidth, padding and border included', async () => {
      render(
        <Panel
          defaultOpen
          matchTriggerWidth
          style={{ border: '2px solid', boxSizing: undefined, padding: 10, width: undefined }}
        />,
      );

      await vi.waitFor(() => expect(panel().offsetWidth).toBe(200));
    });
  });

  describe('the pointer', () => {
    it('can cross the gap to the element, which closes once the pointer leaves it', async () => {
      const onOpenChange = vi.fn();

      render(
        <Panel
          delay={{ close: 500 }}
          onOpenChange={onOpenChange}
          openOn={['hover', 'focus']}
          style={{ margin: 20 }}
        />,
      );
      await movePointer(400, 300);
      await expectShown();

      // The time between the two moves counts, and in CI it can be longer than the default 100ms, which
      // the unit tests check.
      await userEvent.pointer([{ coords: { x: 400, y: 360 } }, { coords: { x: 400, y: 390 } }]);
      expect(document.elementFromPoint(400, 390)).toBe(panel());
      await wait(700);
      expect(onOpenChange).toHaveBeenCalledOnce();
      expect(isShown()).toBe(true);

      await movePointer(10, 10);
      await expectHidden();
      expect(onOpenChange).toHaveBeenLastCalledWith(
        false,
        expect.objectContaining({ reason: 'hover' }),
      );
    });

    it('leaves it open after a click when its trigger is replaced', async () => {
      const { rerender } = render(<Panel openOn={['click', 'hover']} triggerKey="a" />);

      await userEvent.pointer({ coords: { x: 400, y: 300 }, keys: '[MouseLeft]' });
      await expectShown();
      rerender(<Panel openOn={['click', 'hover']} triggerKey="b" />);
      await movePointer(10, 10);
      await wait(250);
      expect(isShown()).toBe(true);
    });

    it('does not open it when it leaves before the delay', async () => {
      const onOpenChange = vi.fn();

      render(
        <Panel delay={{ open: 400 }} onOpenChange={onOpenChange} openOn={['hover', 'focus']} />,
      );
      await userEvent.pointer([{ coords: { x: 400, y: 300 } }, { coords: { x: 10, y: 10 } }]);
      await wait(600);
      expect(onOpenChange).not.toHaveBeenCalled();

      await movePointer(400, 300);
      expect(isShown()).toBe(false);
      await expectShown();
    });

    it('keeps it open with a click once it leaves', async () => {
      render(<Panel openOn={['hover', 'click']} />);
      await movePointer(400, 300);
      await expectShown();
      await userEvent.pointer('[MouseLeft]');

      await movePointer(10, 10);
      await wait(250);
      expect(isShown()).toBe(true);

      await userEvent.pointer('[MouseLeft]');
      await expectHidden();
    });

    it.runIf(HAS_TOUCH)('opens and closes it with a tap', async () => {
      const onOpenChange = vi.fn();

      render(<Panel onOpenChange={onOpenChange} openOn={['hover', 'click']} />);
      const point = centerOf(trigger());

      await tapAt(point);
      await expectShown();
      await wait(250);
      expect(isShown()).toBe(true);

      await tapAt(point);
      await expectHidden();
      // Not `hover`, though a tap fires `pointerenter` too.
      expect(onOpenChange.mock.calls.map(([, { reason }]) => reason)).toEqual(['click', 'click']);
    });
  });

  describe('when the trigger scrolls out of view', () => {
    // The panel would still fit in the window, above the box that scrolls.
    const renderInScroll = (options: PanelProps, position: 'absolute' | 'fixed' = 'fixed') => {
      render(
        <div
          data-testid="scroll"
          style={{
            height: 200,
            left: 100,
            overflow: 'auto',
            position,
            top: 200,
            width: 400,
          }}
        >
          <Panel {...options} openOn="click" placement="top" triggerStyle={{ marginTop: 20 }} />
          <div style={{ height: 1000 }} />
        </div>,
      );

      return page.getByTestId('scroll').element();
    };

    it.each(['absolute', 'fixed'] as const)(
      'is hidden until the trigger comes back, in a box with position: %s',
      async (box) => {
        const scroll = renderInScroll({ children: 'Text' }, box);

        await userEvent.click(trigger());
        await expectShown();
        const { x, y } = centerOf(panel());
        expect(document.elementFromPoint(x, y)).toBe(panel());

        scroll.scrollTop = 150;
        await vi.waitFor(() => expect(panel()).toHaveAttribute('data-anchor-hidden'));
        const hidden = centerOf(panel());
        expect(hidden.y).toBeGreaterThan(0);
        expect(document.elementFromPoint(hidden.x, hidden.y)).not.toBe(panel());
        expect(isShown()).toBe(true);

        scroll.scrollTop = 0;
        await vi.waitFor(() => expect(panel()).not.toHaveAttribute('data-anchor-hidden'));
        expect(document.elementFromPoint(x, y)).toBe(panel());
      },
    );

    // The initial value before Chrome 142, where the browser hides nothing by itself.
    it('is hidden with `position-visibility: always` too', async () => {
      const scroll = renderInScroll({ style: { positionVisibility: 'always' } });

      await userEvent.click(trigger());
      await expectShown();
      expect(getComputedStyle(panel()).visibility).toBe('visible');

      scroll.scrollTop = 150;
      await vi.waitFor(() => expect(getComputedStyle(panel()).visibility).toBe('hidden'));
      expect(getComputedStyle(panel()).positionVisibility).toBe('always');

      scroll.scrollTop = 0;
      await vi.waitFor(() => expect(getComputedStyle(panel()).visibility).toBe('visible'));
    });

    it('stays hidden while it closes, and is in view when it opens again', async () => {
      const scroll = renderInScroll({
        children: (
          <>
            <style>{'[data-ending-style] { opacity: 0; transition: opacity 5s; }'}</style>
            <button type="button">Inside</button>
          </>
        ),
        initialFocus: 'first',
      });
      const inside = () => page.getByRole('button', { name: 'Inside' }).element();

      await userEvent.click(trigger());
      await vi.waitFor(() => expect(inside()).toHaveFocus());
      scroll.scrollTop = 150;
      await vi.waitFor(() => expect(panel()).toHaveAttribute('data-ending-style'));
      expect(isShown()).toBe(true);
      expect(getComputedStyle(panel()).visibility).toBe('hidden');

      for (const animation of panel().getAnimations()) {
        animation.finish();
      }
      await expectHidden();

      scroll.scrollTop = 0;
      await userEvent.click(trigger());
      await vi.waitFor(() => expect(inside()).toHaveFocus());
      expect(getComputedStyle(panel()).visibility).toBe('visible');
    });

    it('takes the focus when it opens again before it has closed', async () => {
      const onOpenChange = vi.fn();
      const scroll = renderInScroll({
        children: (
          <>
            <style>{'[data-ending-style] { opacity: 0; transition: opacity 5s; }'}</style>
            <button type="button">Inside</button>
          </>
        ),
        initialFocus: 'first',
        onOpenChange,
      });
      const inside = () => page.getByRole('button', { name: 'Inside' }).element();

      await userEvent.click(trigger());
      await vi.waitFor(() => expect(inside()).toHaveFocus());
      scroll.scrollTop = 150;
      await vi.waitFor(() => expect(panel()).toHaveAttribute('data-ending-style'));

      // Out of view, it closes again.
      onOpenChange.mockClear();
      await userEvent.keyboard('{Enter}');
      await vi.waitFor(() =>
        expect(onOpenChange).toHaveBeenLastCalledWith(false, { reason: 'anchor-hidden' }),
      );
      expect(trigger()).toHaveFocus();
      // React renders after that call: until then, a click on the trigger would still ask to close.
      await vi.waitFor(() => expect(panel()).toHaveAttribute('data-ending-style'));

      scroll.scrollTop = 0;
      (trigger() as HTMLElement).click();
      await vi.waitFor(() => expect(inside()).toHaveFocus());
      expect(getComputedStyle(panel()).visibility).toBe('visible');
    });

    it('stays in view when the trigger is not displayed', async () => {
      render(<Panel openOn="click" />);
      await userEvent.click(trigger());
      await expectShown();

      const hidden = trigger() as HTMLElement;
      hidden.style.display = 'none';
      await vi.waitFor(() => expect(panel()).toHaveAttribute('data-anchor-hidden'));
      await wait(100);
      expect(getComputedStyle(panel()).visibility).toBe('visible');
    });

    it('stays in view when the page scrolls past the trigger and it is taller', async () => {
      render(
        <div style={{ height: 3000 }}>
          <Panel openOn="click" style={{ height: 400 }} triggerStyle={{ marginTop: 20 }} />
        </div>,
      );
      await userEvent.click(trigger());
      await expectShown();

      window.scrollTo(0, 200);
      await vi.waitFor(() => expect(panel()).toHaveAttribute('data-anchor-hidden'));
      expect(trigger().getBoundingClientRect().bottom).toBeLessThan(0);
      await wait(100);
      expect(document.elementFromPoint(centerOf(panel()).x, 100)).toBe(panel());
    });

    it('stays open with the focus inside while the page scrolls past the trigger, until it leaves too', async () => {
      const onOpenChange = vi.fn();

      render(
        <div style={{ height: 3000 }}>
          <Panel
            initialFocus="first"
            onOpenChange={onOpenChange}
            openOn="click"
            style={{ height: 400 }}
            triggerStyle={{ marginTop: 20 }}
          >
            <button type="button">Inside</button>
          </Panel>
        </div>,
      );
      const inside = page.getByRole('button', { name: 'Inside' });

      await userEvent.click(trigger());
      await vi.waitFor(() => expect(inside.element()).toHaveFocus());
      onOpenChange.mockClear();

      window.scrollTo(0, 200);
      await vi.waitFor(() => expect(panel()).toHaveAttribute('data-anchor-hidden'));
      await wait(100);
      expect(onOpenChange).not.toHaveBeenCalled();
      expect(inside.element()).toHaveFocus();

      window.scrollTo(0, 900);
      await expectHidden();
      expect(onOpenChange).toHaveBeenLastCalledWith(false, { reason: 'anchor-hidden' });
      expect(trigger()).toHaveFocus();
      expect(window.scrollY).toBe(900);
    });

    it('stays open while an element inside it has the focus and is in view', async () => {
      render(
        <div style={{ height: 3000 }}>
          <Panel openOn="click" triggerStyle={{ marginTop: 20 }}>
            <Tall />
          </Panel>
        </div>,
      );
      await userEvent.click(trigger());
      await expectShown();
      await userEvent.click(page.getByRole('button', { name: 'Open tall' }));
      const inside = page.getByRole('button', { name: 'Inside' });
      await vi.waitFor(() => expect(inside.element()).toHaveFocus());

      window.scrollTo(0, 300);
      await vi.waitFor(() => expect(panel()).toHaveAttribute('data-anchor-hidden'));
      await wait(100);
      expect(panel().getBoundingClientRect().bottom).toBeLessThan(0);
      expect(page.getByTestId('tall').element().getBoundingClientRect().bottom).toBeGreaterThan(0);
      expect(isShown()).toBe(true);
      expect(inside.element()).toHaveFocus();
    });

    it('hides an element open inside it too', async () => {
      const scroll = renderInScroll({ children: <Inner /> });

      await userEvent.click(trigger());
      await expectShown();
      // With the pointer: with the focus inside, the panel would close.
      await page.getByRole('button', { name: 'Inner trigger' }).hover();
      const inner = page.getByTestId('inner').element();
      await vi.waitFor(() => expect(inner.matches(':popover-open')).toBe(true));

      scroll.scrollTop = 150;
      await vi.waitFor(() => expect(panel()).toHaveAttribute('data-anchor-hidden'));
      const { x, y } = centerOf(inner);
      expect(document.elementFromPoint(x, y)).not.toBe(inner);
    });

    describe('with an element opened inside it, but rendered in a portal', () => {
      const style: CSSProperties = { positionVisibility: 'always' };

      const openPortaled = async (name: string) => {
        // Not a real click: with the focus inside, the panel would close.
        // And by its text: a hidden button has no role.
        (page.getByText(`Open ${name}`, { exact: true }).element() as HTMLElement).click();

        const element = page.getByTestId(name).element() as HTMLElement;

        await vi.waitFor(() => expect(element.matches(':popover-open')).toBe(true));

        return element;
      };

      const isInView = (element: HTMLElement) => {
        const { x, y } = centerOf(element);

        // Inside the window, or `elementFromPoint` would say nothing about it.
        expect(y).toBeGreaterThan(0);

        return element.contains(document.elementFromPoint(x, y));
      };

      it('hides that one too, until the trigger comes back', async () => {
        const scroll = renderInScroll({ children: <Portaled name="inner" />, style });

        await userEvent.click(trigger());
        await expectShown();
        const inner = await openPortaled('inner');
        expect(isInView(inner)).toBe(true);

        scroll.scrollTop = 150;
        await vi.waitFor(() => expect(panel()).toHaveAttribute('data-anchor-hidden'));
        await vi.waitFor(() => expect(isInView(inner)).toBe(false));
        expect(inner).toHaveAttribute('data-anchor-hidden');
        expect(inner.matches(':popover-open')).toBe(true);

        scroll.scrollTop = 0;
        await vi.waitFor(() => expect(isInView(inner)).toBe(true));
        expect(inner).not.toHaveAttribute('data-anchor-hidden');
      });

      it('hides one opened from a portal in turn', async () => {
        const scroll = renderInScroll({
          children: (
            <Portaled name="inner">
              <Portaled name="innermost" />
            </Portaled>
          ),
          style,
        });

        await userEvent.click(trigger());
        await expectShown();
        await openPortaled('inner');
        const innermost = await openPortaled('innermost');
        expect(isInView(innermost)).toBe(true);

        scroll.scrollTop = 150;
        await vi.waitFor(() => expect(isInView(innermost)).toBe(false));

        scroll.scrollTop = 0;
        await vi.waitFor(() => expect(isInView(innermost)).toBe(true));
      });

      it('closes both with the focus in that one, which goes to the trigger in the page', async () => {
        const onInnerOpenChange = vi.fn();
        const onOpenChange = vi.fn();
        const scroll = renderInScroll({
          children: (
            <Portaled initialFocus="first" name="inner" onOpenChange={onInnerOpenChange}>
              <button type="button">Inside</button>
            </Portaled>
          ),
          onOpenChange,
          style,
        });

        await userEvent.click(trigger());
        await expectShown();
        const inner = await openPortaled('inner');
        await vi.waitFor(() =>
          expect(page.getByRole('button', { name: 'Inside' }).element()).toHaveFocus(),
        );
        onInnerOpenChange.mockClear();
        onOpenChange.mockClear();

        scroll.scrollTop = 150;
        await expectHidden();
        await vi.waitFor(() => expect(inner.matches(':popover-open')).toBe(false));
        // As for one that is inside it in the DOM.
        expect(onOpenChange.mock.calls).toEqual([[false, { reason: 'anchor-hidden' }]]);
        expect(onInnerOpenChange.mock.calls).toEqual([[false, { reason: 'parent-close' }]]);
        expect(trigger()).toHaveFocus();
        expect(scroll.scrollTop).toBe(150);
      });

      it('closes three with the focus in the innermost one', async () => {
        const reasons: string[] = [];
        const log =
          (name: string): UseAnchoredProps['onOpenChange'] =>
          (open, { reason }) => {
            if (!open) {
              reasons.push(`${name}: ${reason}`);
            }
          };
        const scroll = renderInScroll({
          children: (
            <Portaled name="inner" onOpenChange={log('inner')}>
              <Portaled initialFocus="first" name="innermost" onOpenChange={log('innermost')}>
                <button type="button">Inside</button>
              </Portaled>
            </Portaled>
          ),
          onOpenChange: log('outer'),
          style,
        });

        await userEvent.click(trigger());
        await expectShown();
        await openPortaled('inner');
        const innermost = await openPortaled('innermost');
        await vi.waitFor(() =>
          expect(page.getByRole('button', { name: 'Inside' }).element()).toHaveFocus(),
        );

        scroll.scrollTop = 150;
        await expectHidden();
        await vi.waitFor(() => expect(innermost.matches(':popover-open')).toBe(false));
        expect(reasons).toEqual([
          'outer: anchor-hidden',
          'inner: parent-close',
          'innermost: parent-close',
        ]);
        expect(trigger()).toHaveFocus();
      });

      it('leaves the focus where it is when that one opens while hidden', async () => {
        const scroll = renderInScroll({
          children: (
            <Portaled initialFocus="first" name="inner">
              <button type="button">Inside</button>
            </Portaled>
          ),
          style,
        });

        await userEvent.click(trigger());
        await expectShown();
        // Safari does not focus a button on click.
        (trigger() as HTMLElement).focus();
        scroll.scrollTop = 150;
        await vi.waitFor(() => expect(getComputedStyle(panel()).visibility).toBe('hidden'));

        const inner = await openPortaled('inner');
        await wait(100);
        expect(getComputedStyle(inner).visibility).toBe('hidden');
        expect(trigger()).toHaveFocus();
      });

      it('keeps that one hidden when it stays open after the outer one closes', async () => {
        const scroll = renderInScroll({ children: <Portaled name="inner" open />, style });

        await userEvent.click(trigger());
        await expectShown();
        const inner = page.getByTestId('inner').element() as HTMLElement;
        scroll.scrollTop = 150;
        await vi.waitFor(() => expect(getComputedStyle(inner).visibility).toBe('hidden'));

        (trigger() as HTMLElement).click();
        await expectHidden();
        await wait(100);
        expect(inner.matches(':popover-open')).toBe(true);
        expect(getComputedStyle(inner).visibility).toBe('hidden');

        scroll.scrollTop = 0;
        (trigger() as HTMLElement).click();
        await expectShown();
        await vi.waitFor(() => expect(getComputedStyle(inner).visibility).toBe('visible'));
      });

      it('hides that one while it closes', async () => {
        const scroll = renderInScroll({
          children: (
            <Portaled name="inner">
              <style>{EXIT}</style>
            </Portaled>
          ),
          style,
        });

        await userEvent.click(trigger());
        await expectShown();
        const inner = await openPortaled('inner');
        (page.getByRole('button', { name: 'Open inner' }).element() as HTMLElement).click();
        await vi.waitFor(() => expect(inner).toHaveAttribute('data-ending-style'));
        expect(getComputedStyle(inner).visibility).toBe('visible');

        scroll.scrollTop = 150;
        await vi.waitFor(() => expect(getComputedStyle(inner).visibility).toBe('hidden'));
        expect(inner.matches(':popover-open')).toBe(true);
      });

      it('keeps it hidden when one component closes both at once', async () => {
        render(
          <div
            data-testid="scroll"
            style={{ height: 200, left: 100, overflow: 'auto', position: 'fixed', top: 200 }}
          >
            <Both />
            <div style={{ height: 1000 }} />
          </div>,
        );
        await userEvent.click(trigger());
        await expectShown();
        const inner = await openPortaled('inner');
        page.getByTestId('scroll').element().scrollTop = 150;
        await vi.waitFor(() => expect(getComputedStyle(inner).visibility).toBe('hidden'));

        const close = page.getByRole('button', { name: 'Close both' }).element() as HTMLElement;
        close.click();
        await vi.waitFor(() => expect(inner).toHaveAttribute('data-ending-style'));
        await wait(100);
        expect(inner.matches(':popover-open')).toBe(true);
        expect(getComputedStyle(inner).visibility).toBe('hidden');
      });

      it('keeps that one hidden while both close', async () => {
        const scroll = renderInScroll({
          children: (
            <Portaled initialFocus="first" name="inner">
              <style>{EXIT}</style>
              <button type="button">Inside</button>
            </Portaled>
          ),
          style,
        });

        await userEvent.click(trigger());
        await expectShown();
        const inner = await openPortaled('inner');
        await vi.waitFor(() =>
          expect(page.getByRole('button', { name: 'Inside' }).element()).toHaveFocus(),
        );

        scroll.scrollTop = 150;
        await vi.waitFor(() => expect(inner).toHaveAttribute('data-ending-style'));
        // The outer one goes first.
        for (const animation of panel().getAnimations()) {
          animation.finish();
        }
        await expectHidden();
        expect(inner.matches(':popover-open')).toBe(true);
        expect(getComputedStyle(inner).visibility).toBe('hidden');
      });
    });

    it('closes with the focus inside, which goes to the trigger without scrolling back', async () => {
      const onOpenChange = vi.fn();
      const scroll = renderInScroll({
        children: <button type="button">Inside</button>,
        initialFocus: 'first',
        onOpenChange,
      });

      await userEvent.click(trigger());
      await vi.waitFor(() =>
        expect(page.getByRole('button', { name: 'Inside' }).element()).toHaveFocus(),
      );

      scroll.scrollTop = 150;
      await expectHidden();
      expect(onOpenChange).toHaveBeenLastCalledWith(false, { reason: 'anchor-hidden' });
      expect(trigger()).toHaveFocus();
      expect(scroll.scrollTop).toBe(150);
    });
  });

  // The browser moves a centered element that does not fit: its middle is no longer the trigger's.
  it.each([
    ['in the middle', { left: 300 }],
    ['at the left edge', { left: 0 }],
    ['at the right edge', { left: 600 }],
  ])('tells where the center of a trigger %s is, for an arrow', async (_name, place) => {
    render(
      <Panel
        openOn="click"
        placement="top"
        style={{ borderLeft: '10px solid', width: 400 }}
        triggerStyle={{ ...MIDDLE, ...place }}
      />,
    );

    await userEvent.click(trigger());

    const panel = page.getByTestId('panel').element() as HTMLElement;

    await vi.waitFor(() => expect(panel.matches(':popover-open')).toBe(true));

    const x = Number.parseFloat(panel.style.getPropertyValue('--jarl-anchor-x'));
    const y = Number.parseFloat(panel.style.getPropertyValue('--jarl-anchor-y'));
    const { left, top } = panel.getBoundingClientRect();
    const center = centerOf(trigger());

    // From inside the border, where an absolutely positioned arrow starts.
    expect(left + 10 + x).toBeCloseTo(center.x, 0);
    expect(top + y).toBeCloseTo(center.y, 0);
  });

  it('opens again when an arrow key clicks the button that already had the focus', async () => {
    render(<Clicked />);
    const button = page.getByRole('button').element() as HTMLElement;
    const isOpen = () => page.getByText('Items').element().matches(':popover-open');

    button.focus();
    await vi.waitFor(() => expect(isOpen()).toBe(true));
    await userEvent.keyboard('{Escape}');
    await vi.waitFor(() => expect(isOpen()).toBe(false));
    await userEvent.keyboard('{ArrowDown}');
    await vi.waitFor(() => expect(isOpen()).toBe(true));
  });

  // The browser clicks the radio that the arrow keys reach.
  describe('on the radios of a group', () => {
    const panel = (name: string) => page.getByText(`About ${name}`, { exact: true }).element();
    const expectOpen = (name: string, open: boolean) =>
      vi.waitFor(() => expect(panel(name).matches(':popover-open')).toBe(open));

    it('does not take an arrow key for a click that keeps it open', async () => {
      render(<Options openOn={['click', 'focus']} />);
      await userEvent.tab();
      await expectOpen('Free', true);

      await userEvent.keyboard('{ArrowDown}');
      await expectOpen('Pro', true);
      await expectOpen('Free', false);

      await userEvent.keyboard('{ArrowDown}');
      await expectOpen('Team', true);
      await expectOpen('Pro', false);
    });

    it('keeps it open after Space', async () => {
      render(<Options openOn={['click', 'focus']} />);
      await userEvent.tab();
      await userEvent.keyboard('[Space]');
      await userEvent.keyboard('{ArrowDown}');
      await expectOpen('Pro', true);
      await expectOpen('Free', true);
    });

    it('opens on an arrow key with only `click`, as the radio is chosen', async () => {
      render(<Options openOn="click" />);
      await userEvent.tab();
      await userEvent.keyboard('{ArrowDown}');
      await expectOpen('Pro', true);
    });
  });

  it('warns when a ref next to the spread keeps the element hidden', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    onTestFinished(() => warn.mockRestore());

    render(<RefOutside />);
    await userEvent.click(trigger());

    await vi.waitFor(() =>
      expect(warn).toHaveBeenCalledExactlyOnceWith(
        expect.stringContaining('getFloatingProps({ ref })'),
      ),
    );
    expect(page.getByTestId('panel').element().matches(':popover-open')).toBe(false);
  });
});
