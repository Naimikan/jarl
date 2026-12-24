import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { page, server, userEvent } from 'vitest/browser';
import type { ReactNode } from 'react';

import {
  centerOf,
  dragMouse,
  HAS_TOUCH,
  pressAt,
  swipeUp,
  tapAt,
} from '@/__tests__/input.test-utils';

import { useFloating } from './useFloating';
import type { UseFloatingProps } from '../types/Floating.types';

interface PanelProps extends UseFloatingProps {
  children?: ReactNode;
  className?: string;
}

// The browser centers an open popover in the window, away from the trigger at the top.
const Panel = ({ children = 'Text of the panel', className, ...options }: PanelProps) => {
  const { getFloatingProps, getTriggerProps, open, setOpen } = useFloating(options);

  return (
    <>
      <button type="button" {...getTriggerProps({ onClick: () => setOpen(!open) })}>
        Open
      </button>
      <div {...getFloatingProps({ className })} data-testid="panel">
        {children}
      </div>
    </>
  );
};

const button = (name: string) => page.getByRole('button', { name, exact: true });
const panel = () => page.getByTestId('panel').element();
const isShown = () => panel().matches(':popover-open');

const openPanel = async () => {
  await button('Open').click();
  await vi.waitFor(() => {
    expect(isShown()).toBe(true);
    expect(panel()).not.toHaveAttribute('data-starting-style');
  });
};

const expectHidden = () => vi.waitFor(() => expect(isShown()).toBe(false));

describe('useFloating in a browser', () => {
  it('shows the element above the page and outside a container that clips it', async () => {
    render(
      <>
        <div style={{ blockSize: 40, contain: 'paint' }}>
          <Panel />
        </div>
        <div data-testid="cover" style={{ inset: '100px 0 0', position: 'fixed', zIndex: 9999 }} />
      </>,
    );
    const middle = { x: window.innerWidth / 2, y: window.innerHeight / 2 };

    expect(document.elementFromPoint(middle.x, middle.y)).toBe(page.getByTestId('cover').element());

    await openPanel();
    expect(document.elementFromPoint(middle.x, middle.y)).toBe(panel());
  });

  describe('a press outside', () => {
    it('closes it and leaves the focus on the body, on a part of the page that takes none', async () => {
      render(
        <>
          <Panel>
            <button type="button">Inside</button>
          </Panel>
          <p>Text of the page</p>
        </>,
      );
      await openPanel();
      await button('Inside').click();
      expect(button('Inside').element()).toHaveFocus();

      await page.getByText('Text of the page').click();

      await expectHidden();
      expect(document.body).toHaveFocus();
    });

    it('closes it and still presses the button it lands on', async () => {
      const onClick = vi.fn();

      render(
        <>
          <Panel initialFocus="first" />
          <button onClick={onClick} type="button">
            Other
          </button>
        </>,
      );
      await openPanel();
      await button('Other').click();

      await expectHidden();
      expect(onClick).toHaveBeenCalledOnce();
      expect(button('Other').element()).toHaveFocus();
    });

    it('closes it on its trigger, without opening it again', async () => {
      const onOpenChange = vi.fn();

      render(<Panel onOpenChange={onOpenChange} />);
      await openPanel();
      await button('Open').click();

      await expectHidden();
      expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([true, false]);
    });

    it('does not count when it selects text from the inside out', async () => {
      const onOpenChange = vi.fn();

      render(<Panel onOpenChange={onOpenChange} />);
      await openPanel();
      await dragMouse(centerOf(panel()), { x: 700, y: 550 });

      expect(String(getSelection())).not.toBe('');
      expect(onOpenChange).toHaveBeenCalledOnce();
      expect(isShown()).toBe(true);
    });

    it.runIf(HAS_TOUCH)(
      'closes it with a tap, but not with a touch that scrolls the page',
      async () => {
        const onOpenChange = vi.fn();

        render(
          <div style={{ blockSize: 3000 }}>
            <Panel onOpenChange={onOpenChange} />
          </div>,
        );
        await openPanel();

        await swipeUp({ x: 100, y: 500 }, 300);
        await vi.waitFor(() => expect(window.scrollY).toBeGreaterThan(0));
        expect(onOpenChange).toHaveBeenCalledOnce();
        expect(isShown()).toBe(true);

        await tapAt({ x: 100, y: 500 });
        await expectHidden();
      },
    );
  });

  describe('the keyboard', () => {
    it('closes it with closeOnFocusOut once Tab leaves the element and its trigger', async () => {
      render(
        <>
          <button type="button">Before</button>
          <Panel closeOnFocusOut>
            <button type="button">First</button>
            <button type="button">Last</button>
          </Panel>
          <button type="button">After</button>
        </>,
      );
      await openPanel();

      await userEvent.tab();
      await userEvent.tab();
      expect(button('Last').element()).toHaveFocus();
      expect(isShown()).toBe(true);
      await userEvent.tab();
      await expectHidden();
      expect(button('After').element()).toHaveFocus();

      await openPanel();
      await userEvent.tab();
      await userEvent.tab({ shift: true });
      expect(button('Open').element()).toHaveFocus();
      expect(isShown()).toBe(true);
      await userEvent.tab({ shift: true });
      await expectHidden();
      expect(button('Before').element()).toHaveFocus();
    });

    it('starts on the first control that can take the focus', async () => {
      render(
        <Panel initialFocus="first">
          <button style={{ display: 'none' }} type="button">
            Not displayed
          </button>
          <button style={{ visibility: 'hidden' }} type="button">
            Not visible
          </button>
          <fieldset disabled>
            <button type="button">Disabled</button>
          </fieldset>
          <button type="button">Ready</button>
        </Panel>,
      );
      await openPanel();

      expect(button('Ready').element()).toHaveFocus();
    });
  });

  it('is inert while it fades out, with the focus back, and hides when the transition ends', async () => {
    // How far the transition was when the hook said it had closed.
    const opacities: string[] = [];
    const onClick = vi.fn();

    render(
      <>
        <style>
          {'.fade { transition: opacity 1s; } .fade[data-ending-style] { opacity: 0; }'}
        </style>
        <button onClick={onClick} style={{ inset: '200px 100px', position: 'fixed' }} type="button">
          Under
        </button>
        <Panel
          className="fade"
          initialFocus="first"
          onClosed={() => opacities.push(getComputedStyle(panel()).opacity)}
        >
          <button type="button">Inside</button>
        </Panel>
      </>,
    );
    await openPanel();
    const middle = centerOf(panel());

    await userEvent.keyboard('{Escape}');
    await vi.waitFor(() => expect(button('Open').element()).toHaveFocus());
    // Paused, so a slow machine does not reach the end before the checks.
    const [transition] = panel().getAnimations();
    transition?.pause();
    await pressAt(middle);

    expect(onClick).toHaveBeenCalledOnce();
    expect(isShown()).toBe(true);
    expect(opacities).toEqual([]);

    transition?.finish();

    await expectHidden();
    expect(opacities).toEqual(['0']);
  });

  it('keeps the page from scrolling or moving with lockScroll, but not the element', async () => {
    render(
      <div data-testid="page" style={{ blockSize: 3000 }}>
        <Panel lockScroll>
          <div data-testid="list" style={{ blockSize: 100, overflow: 'auto' }}>
            <div style={{ blockSize: 1000 }}>Long list</div>
          </div>
        </Panel>
      </div>,
    );
    const content = page.getByTestId('page').element();
    const list = page.getByTestId('list').element();
    const { width } = content.getBoundingClientRect();

    // The scrollbars of the others take no room when they run headless.
    if (server.browser === 'chromium') {
      expect(window.innerWidth).toBeGreaterThan(document.documentElement.clientWidth);
    }

    await openPanel();
    expect(content.getBoundingClientRect().width).toBe(width);

    await userEvent.wheel(list, { delta: { y: 50 } });
    await vi.waitFor(() => expect(list.scrollTop).toBeGreaterThan(0));
    await userEvent.wheel(button('Open'), { delta: { y: 100 } });
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(window.scrollY).toBe(0);

    await userEvent.keyboard('{Escape}');
    await expectHidden();
    expect(content.getBoundingClientRect().width).toBe(width);
    await userEvent.wheel(button('Open'), { delta: { y: 100 } });
    await vi.waitFor(() => expect(window.scrollY).toBeGreaterThan(0));
  });
});
