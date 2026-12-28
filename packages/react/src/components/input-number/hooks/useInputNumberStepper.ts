'use client';

import {
  type MouseEvent,
  type PointerEvent,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useSyncExternalStore,
} from 'react';

import { InputGroupContext } from '@/components/input/contexts/InputGroup.context';
import { useLatest } from '@/hooks/useLatest';

import type { InputNumberControl } from '../types/InputNumber.types';

const HOLD_DELAY = 400;
const HOLD_INTERVAL = 60;
// How long after a press a click with no `detail` still belongs to it.
const CLICK_DELAY = 300;

const getServerControl = () => null;

// A `<fieldset>` or the element in `render` can disable the button too, and only the DOM knows.
const isDisabled = (element: HTMLElement) => element.matches(':disabled, [aria-disabled="true"]');

interface UseInputNumberStepperReturn {
  enabled: boolean;
  handleClick: (event: MouseEvent<HTMLElement>) => void;
  handleMouseDown: (event: MouseEvent<HTMLElement>) => void;
  handlePointerDown: (event: PointerEvent<HTMLElement>) => void;
  handlePointerLeave: () => void;
  inputId: string | undefined;
}

/**
 * The state and the press handling of a stepper part: one step on a press, then one every
 * `HOLD_INTERVAL` while the press is held, and one step on a click from the keyboard or assistive
 * technologies (which have no press). With a finger or a pen, the first step waits for the click or
 * the hold, so scrolling the page from the button does not step.
 */
export const useInputNumberStepper = (
  direction: 'increment' | 'decrement',
  part: string,
  disabled: boolean,
): UseInputNumberStepperReturn => {
  const group = useContext(InputGroupContext);

  if (!group) {
    throw new Error(`Jarl: ${part} must be used inside an InputGroup, next to an InputNumber.`);
  }

  const stored = useSyncExternalStore(group.control.subscribe, group.control.get, getServerControl);
  const control = stored?.kind === 'number' ? (stored as InputNumberControl) : null;
  const can = direction === 'increment' ? 'canIncrement' : 'canDecrement';
  const enabled = !disabled && control !== null && control[can];

  const latestControl = useLatest(control);
  const latestEnabled = useLatest(enabled);
  const timers = useRef<{
    interval?: ReturnType<typeof setInterval>;
    timeout?: ReturnType<typeof setTimeout>;
  }>({});
  const press = useRef<{ endedAt: number; state: 'none' | 'pending' | 'stepped' }>({
    endedAt: 0,
    state: 'none',
  });

  const viewRef = useRef<Window | null>(null);

  const stop = useCallback(() => {
    clearTimeout(timers.current.timeout);
    clearInterval(timers.current.interval);
    timers.current = {};
    press.current.endedAt = Date.now();
    viewRef.current?.removeEventListener('pointerup', stop, true);
    viewRef.current?.removeEventListener('pointercancel', stop, true);
    viewRef.current = null;
  }, []);

  useEffect(() => stop, [stop]);

  const stepOnce = () => latestControl.current?.[direction]();

  // The button can be disabled, or replaced by another element, while the press is still held.
  const repeat = (button: HTMLElement) => {
    if (latestEnabled.current && button.isConnected && !isDisabled(button)) {
      press.current.state = 'stepped';
      stepOnce();
    } else {
      stop();
    }
  };

  const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
    const button = event.currentTarget;

    // A press on the icon of a disabled button still sends this event.
    if (event.button !== 0 || !enabled || isDisabled(button)) {
      return;
    }

    // Keeps the text of the field from being selected while the press is held.
    event.preventDefault();

    // On touch, focusing the field would open the virtual keyboard on every press.
    if (event.pointerType === 'mouse') {
      latestControl.current?.focus();
    }

    stop();

    if (event.pointerType === 'mouse') {
      press.current.state = 'stepped';
      stepOnce();
    } else {
      press.current.state = 'pending';
    }

    timers.current.timeout = setTimeout(() => {
      timers.current.interval = setInterval(() => repeat(button), HOLD_INTERVAL);
    }, HOLD_DELAY);
    // The window of the button, which may be in an iframe. Capture: the press also ends when a handler on
    // the way stops the event.
    viewRef.current = button.ownerDocument.defaultView ?? window;
    viewRef.current.addEventListener('pointerup', stop, true);
    viewRef.current.addEventListener('pointercancel', stop, true);
  };

  // A press keeps the focus in the field.
  const handleMouseDown = (event: MouseEvent<HTMLElement>) => {
    event.preventDefault();
  };

  // `detail` is 0 for a click without a press: Enter, Space, or a screen reader. Some assistive
  // technologies send the press too, and then the click is not a second step.
  const handleClick = (event: MouseEvent<HTMLElement>) => {
    const { endedAt, state } = press.current;

    press.current.state = 'none';

    if (isDisabled(event.currentTarget)) {
      return;
    }

    if (
      state === 'pending' ||
      (event.detail === 0 && !(state === 'stepped' && Date.now() - endedAt < CLICK_DELAY))
    ) {
      stepOnce();
    }
  };

  return {
    enabled,
    handleClick,
    handleMouseDown,
    handlePointerDown,
    handlePointerLeave: stop,
    inputId: control?.inputId,
  };
};
