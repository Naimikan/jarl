import { cdp, server, userEvent } from 'vitest/browser';

// Its type comes from the provider, which would bring the Node types into `src`.
interface Session {
  send: (method: string, params: object) => Promise<unknown>;
}

interface Point {
  x: number;
  y: number;
}

export const centerOf = (element: Element): Point => {
  const { height, left, top, width } = element.getBoundingClientRect();

  return { x: left + width / 2, y: top + height / 2 };
};

/**
 * Presses the mouse at a point of the window, on whatever is there. `click()` on an element waits until
 * nothing covers it, which never happens behind a dialog.
 */
export const pressAt = (coords: Point): Promise<void> =>
  userEvent.pointer({ coords, keys: '[MouseLeft]' });

/** Presses the mouse at a point and releases it at another one. */
export const dragMouse = (from: Point, to: Point): Promise<void> =>
  userEvent.pointer([
    { coords: from, keys: '[MouseLeft>]' },
    { coords: to },
    { coords: to, keys: '[/MouseLeft]' },
  ]);

/** `tapAt` and `swipeUp` need the DevTools protocol, which only Chromium has. */
export const HAS_TOUCH: boolean = server.browser === 'chromium';

const sendTouch = (type: 'touchEnd' | 'touchMove' | 'touchStart', touchPoints: Point[]) => {
  // The tests run in an iframe, and these are coordinates of the page around it.
  // Vitest's UI scales it down.
  const frame = window.frameElement?.getBoundingClientRect() ?? new DOMRect();
  const scale = frame.width ? frame.width / window.innerWidth : 1;

  return (cdp() as unknown as Session).send('Input.dispatchTouchEvent', {
    type,
    touchPoints: touchPoints.map(({ x, y }) => ({
      x: x * scale + frame.left,
      y: y * scale + frame.top,
    })),
  });
};

/** A tap. The browser sends the mouse events and the click that follow it, as on a phone. */
export const tapAt = async (point: Point): Promise<void> => {
  await sendTouch('touchStart', [point]);
  await sendTouch('touchEnd', []);
};

/** Moves a finger up from a point, which scrolls the page down. */
export const swipeUp = async ({ x, y }: Point, distance: number): Promise<void> => {
  const steps = 10;

  await sendTouch('touchStart', [{ x, y }]);

  for (let step = 1; step <= steps; step += 1) {
    await sendTouch('touchMove', [{ x, y: y - (distance * step) / steps }]);
  }

  await sendTouch('touchEnd', []);
};

/** Time for the browser to do what a test expects not to happen, such as a scroll. */
export const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 150));
