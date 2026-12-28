import type {
  ComponentPropsWithRef,
  FocusEvent,
  HTMLAttributes,
  MouseEvent,
  ReactNode,
  Ref,
  RefCallback,
} from 'react';

import type {
  AnchoredElementProps,
  AnchoredOpenChangeReason,
  AnchoredPlacement,
  AnchoredTriggerProps,
} from '@/utilities/floating/types/Anchored.types';
import type { FloatingUserProps } from '@/utilities/floating/types/Floating.types';
import type { RenderProp } from '@/utils/types/types';

/** Why the open state is changing: a reason of `useAnchored`, or a press on the trigger. */
export type TooltipOpenChangeReason = Exclude<AnchoredOpenChangeReason, 'click'> | 'trigger-press';

export interface TooltipOpenChangeDetails {
  /** The event behind the change, when there is one. */
  event?: Event;
  reason: TooltipOpenChangeReason;
}

export interface UseTooltipProps {
  /**
   * Whether the tooltip starts open (uncontrolled).
   *
   * @default false
   */
  defaultOpen?: boolean;
  /**
   * Milliseconds the pointer waits before the tooltip opens and closes: a number for both, or
   * `{ open, close }`. It closes after at least 100 ms, so the pointer can reach the message. The
   * keyboard never waits.
   *
   * @default { open: 400, close: 0 }
   */
  delay?: number | { close?: number; open?: number };
  /**
   * Whether the tooltip is turned off: it stays closed, also with `open`, and the trigger is not described by it. The
   * trigger itself still works. Turning it on while `open` is `true` calls `onOpenChange(false)`.
   *
   * @default false
   */
  disabled?: boolean;
  /**
   * Whether the tooltip moves to the opposite side when it does not fit where `placement` puts it.
   *
   * @default true
   */
  flip?: boolean;
  /** The `id` of the tooltip element. Generated when left out. */
  id?: string;
  /** Called when the tooltip has closed: after its exit animations, or right away without them. */
  onClosed?: () => void;
  /**
   * Called when the tooltip should open or close, with the reason. Without `open`, the hook updates its
   * own state too.
   */
  onOpenChange?: (open: boolean, details: TooltipOpenChangeDetails) => void;
  /** Called when the tooltip has opened: after its entry animations, or right away without them. */
  onOpened?: () => void;
  /** Whether the tooltip is open (controlled). Pair it with `onOpenChange` to update it. */
  open?: boolean;
  /**
   * Where the tooltip goes, next to the trigger.
   *
   * @default 'top'
   */
  placement?: AnchoredPlacement;
}

/** Props to spread on the tooltip element. */
export interface TooltipElementProps extends AnchoredElementProps {
  role: 'tooltip';
}

/** Props to spread on the element the tooltip is about. */
export interface TooltipTriggerElementProps
  extends Omit<AnchoredTriggerProps, 'onClick' | 'onFocus'> {
  /**
   * Your own, plus the `id` of the tooltip. Without the tooltip when its message is the name of the
   * trigger, which a screen reader would read twice.
   */
  'aria-describedby'?: string | undefined;
  /** Closes the tooltip. */
  onClick: (event: MouseEvent<HTMLElement>) => void;
  /** Opens the tooltip when the focus comes from the keyboard. */
  onFocus: (event: FocusEvent<HTMLElement>) => void;
  /** Tells the focus of a press from the keyboard's. */
  onMouseDown: (event: MouseEvent<HTMLElement>) => void;
}

type Getter<Own> = <P extends FloatingUserProps = Record<never, never>>(
  props?: P,
) => Omit<P, keyof Own> & Own;

export interface UseTooltipReturn {
  /**
   * Returns the props to spread on the tooltip element, merged with yours. Pass your own props here, not
   * next to the spread, so they do not replace the hook's.
   */
  getTooltipProps: Getter<TooltipElementProps>;
  /** Returns the props to spread on the element the tooltip is about, merged with yours. */
  getTriggerProps: Getter<TooltipTriggerElementProps>;
  /** Whether the tooltip is open, or opening. `false` as soon as it starts to close. */
  open: boolean;
  /** Opens or closes the tooltip. Calls `onOpenChange` with the reason `programmatic`. */
  setOpen: (open: boolean) => void;
}

/** Props of the `Tooltip` root: the options of `useTooltip`, and the parts as children. */
export interface TooltipProps extends UseTooltipProps {
  /** `TooltipTrigger` and `TooltipContent`. */
  children?: ReactNode;
}

/**
 * The props the trigger passes to the element it renders through `render`. The ref is a callback, so it
 * fits any element.
 */
export type TooltipTriggerRenderProps = HTMLAttributes<HTMLElement> & {
  ref?: RefCallback<HTMLElement>;
};

/** Props of `TooltipTrigger`: those of a `<button>`, plus `render`. */
export interface TooltipTriggerProps extends Omit<ComponentPropsWithRef<'button'>, 'ref'> {
  /** The element rendered: the `<button>`, or the one in `render`. */
  ref?: Ref<HTMLElement>;
  /**
   * The element to render instead of the `<button>`, such as a themed `Button` or a link, with its text
   * and its props. It has to take the focus. A function gets the props of the part to spread.
   */
  render?: RenderProp<TooltipTriggerRenderProps>;
}

export type TooltipContentProps = ComponentPropsWithRef<'span'>;
