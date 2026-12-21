import type { MouseEvent, RefCallback, RefObject } from 'react';

import type {
  FloatingElementProps,
  FloatingOpenChangeReason,
  FloatingTriggerProps,
  FloatingUserProps,
} from '@/components/floating/types/Floating.types';

/**
 * Why the open state is changing: a reason of `useFloating`, a press on the trigger, or a press on a
 * close button.
 */
export type DialogOpenChangeReason = FloatingOpenChangeReason | 'trigger-press' | 'close-press';

export interface DialogOpenChangeDetails {
  /** The event behind the change, when there is one. */
  event?: Event;
  reason: DialogOpenChangeReason;
}

/** `alertdialog`: a dialog that interrupts to ask for a decision or report something urgent. */
export type DialogRole = 'dialog' | 'alertdialog';

export interface UseDialogProps {
  /**
   * Whether Escape closes the dialog. Only the dialog (or floating element) on top closes, so nested
   * ones close one at a time.
   *
   * @default true
   */
  closeOnEscape?: boolean;
  /**
   * Whether a press outside the dialog, on its backdrop included, closes it. Only the one on top
   * closes. An alert dialog asks for a decision, so it does not close this way unless you set it.
   *
   * @default true, false with role="alertdialog"
   */
  closeOnOutsidePress?: boolean;
  /**
   * Whether the dialog starts open (uncontrolled). It is open from the first render, so it does not
   * move focus in nor call `onOpened`.
   *
   * @default false
   */
  defaultOpen?: boolean;
  /** The `id` of the dialog element. Generated when left out. */
  id?: string;
  /**
   * Where focus goes when the dialog opens. `'first'`: its first focusable element, or the dialog
   * itself when it has none. A ref: that element, such as the least destructive action of an alert
   * dialog.
   *
   * @default 'first'
   */
  initialFocus?: 'first' | RefObject<HTMLElement | null>;
  /**
   * Whether the dialog is modal: the rest of the page is inert and stops scrolling, Tab cycles inside
   * it, and it has `aria-modal`. A non-modal dialog leaves the page usable. An alert dialog is always
   * modal.
   *
   * @default true
   */
  modal?: boolean;
  /** Called when the dialog has closed: after its exit animations, or right away without them. */
  onClosed?: () => void;
  /**
   * Called when the dialog should open or close, with the reason. Without `open`, the hook updates its
   * own state too.
   */
  onOpenChange?: (open: boolean, details: DialogOpenChangeDetails) => void;
  /** Called when the dialog has opened: after its entry animations, or right away without them. */
  onOpened?: () => void;
  /** Whether the dialog is open (controlled). Pair it with `onOpenChange` to update it. */
  open?: boolean;
  /**
   * Whether focus goes back to where it was before opening when the dialog closes. A ref: focus goes
   * to that element instead, for when the one that opened it is gone (a deleted row).
   *
   * @default true
   */
  restoreFocus?: boolean | RefObject<HTMLElement | null>;
  /**
   * The role of the dialog. `alertdialog` is always modal, and does not close on a press outside
   * unless `closeOnOutsidePress` says so.
   *
   * @default 'dialog'
   */
  role?: DialogRole;
}

/** Props to spread on the dialog element. */
export interface DialogElementProps extends FloatingElementProps {
  /** The `id` of the description, while one is rendered. */
  'aria-describedby'?: string;
  /** The `id` of the title, while one is rendered. */
  'aria-labelledby'?: string;
  /** Present when the dialog is modal. */
  'aria-modal'?: true;
  /** Present when the dialog is modal, for the styles of its backdrop. */
  'data-modal'?: '';
  role: DialogRole;
}

/** Props to spread on the element that opens the dialog. */
export interface DialogTriggerProps extends FloatingTriggerProps {
  'aria-controls': string;
  'aria-expanded': boolean;
  'aria-haspopup': 'dialog';
  /** Opens the dialog, or closes it when it is open and not modal. */
  onClick: (event: MouseEvent<HTMLElement>) => void;
}

/** Props to spread on the title or the description of the dialog. */
export interface DialogLabelProps {
  id: string;
  /** Tells the dialog the element is there, so it points to it with `aria-labelledby` or `aria-describedby`. */
  ref: RefCallback<HTMLElement>;
}

/** Props to spread on a button that closes the dialog. */
export interface DialogCloseProps {
  onClick: (event: MouseEvent<HTMLElement>) => void;
}

type Getter<Own> = <P extends FloatingUserProps = Record<never, never>>(
  props?: P,
) => Omit<P, keyof Own> & Own;

export interface UseDialogReturn {
  /** Returns the props to spread on a button that closes the dialog, merged with yours. */
  getCloseProps: Getter<DialogCloseProps>;
  /** Returns the props to spread on the description, merged with yours. */
  getDescriptionProps: Getter<DialogLabelProps>;
  /**
   * Returns the props to spread on the dialog element, merged with yours. Pass your own props here,
   * not next to the spread, so they do not replace the hook's.
   */
  getDialogProps: Getter<DialogElementProps>;
  /** Returns the props to spread on the title, any heading of yours, merged with yours. */
  getTitleProps: Getter<DialogLabelProps>;
  /** Returns the props to spread on the element that opens the dialog, merged with yours. */
  getTriggerProps: Getter<DialogTriggerProps>;
  /** Whether the dialog is open, or opening. `false` as soon as it starts to close. */
  open: boolean;
  /** Opens or closes the dialog. Calls `onOpenChange` with the reason `programmatic`. */
  setOpen: (open: boolean) => void;
}
