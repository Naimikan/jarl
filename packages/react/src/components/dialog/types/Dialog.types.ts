import type {
  ComponentPropsWithRef,
  HTMLAttributes,
  MouseEvent,
  ReactNode,
  Ref,
  RefCallback,
  RefObject,
} from 'react';

import type { ButtonProps } from '@/components/button/types/Button.types';
import type {
  FloatingElementProps,
  FloatingOpenChangeReason,
  FloatingTriggerProps,
  FloatingUserProps,
} from '@/utilities/floating/types/Floating.types';
import type { RenderProp } from '@/utils/types/types';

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
   * Whether a press outside the dialog, on its backdrop included, closes it. A modal dialog closes
   * alone, one per press; a dialog with `modal={false}` closes along with the floating elements on
   * top of it, as they do. An alert dialog asks for a decision, so it does not close this way unless you set it.
   * A function decides for each press, as in `useFloating`: returning `false` counts the press as
   * inside the dialog, as for a press in another library's content rendered through a portal. Use it
   * with `modal={false}`: a modal dialog leaves that content outside its focus trap, so render the
   * content inside the dialog instead.
   *
   * @default true, false with role="alertdialog"
   */
  closeOnOutsidePress?: boolean | ((event: PointerEvent) => boolean);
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
  /**
   * Whether the dialog is open (controlled). Pair it with `onOpenChange` to update it. A dialog mounted
   * with `open` opens then: it takes the focus, and gives it back when it closes or unmounts.
   */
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
export interface DialogTriggerElementProps extends FloatingTriggerProps {
  'aria-controls': string;
  'aria-expanded': boolean;
  'aria-haspopup': 'dialog';
  /** Opens the dialog, or closes it when it is open and not modal. */
  onClick: (event: MouseEvent<HTMLElement>) => void;
}

/** Props to spread on the title or the description of the dialog. */
export interface DialogLabelElementProps {
  id: string;
  /** Tells the dialog the element is there, so it points to it with `aria-labelledby` or `aria-describedby`. */
  ref: RefCallback<HTMLElement>;
}

/** Props to spread on a button that closes the dialog. */
export interface DialogCloseElementProps {
  onClick: (event: MouseEvent<HTMLElement>) => void;
}

type Getter<Own> = <P extends FloatingUserProps = Record<never, never>>(
  props?: P,
) => Omit<P, keyof Own> & Own;

export interface UseDialogReturn {
  /** Returns the props to spread on a button that closes the dialog, merged with yours. */
  getCloseProps: Getter<DialogCloseElementProps>;
  /** Returns the props to spread on the description, merged with yours. */
  getDescriptionProps: Getter<DialogLabelElementProps>;
  /**
   * Returns the props to spread on the dialog element, merged with yours. Pass your own props here,
   * not next to the spread, so they do not replace the hook's.
   */
  getDialogProps: Getter<DialogElementProps>;
  /** Returns the props to spread on the title, any heading of yours, merged with yours. */
  getTitleProps: Getter<DialogLabelElementProps>;
  /** Returns the props to spread on the element that opens the dialog, merged with yours. */
  getTriggerProps: Getter<DialogTriggerElementProps>;
  /** Whether the dialog is open, or opening. `false` as soon as it starts to close. */
  open: boolean;
  /** Opens or closes the dialog. Calls `onOpenChange` with the reason `programmatic`. */
  setOpen: (open: boolean) => void;
}

/** Props of the `Dialog` root: the options of `useDialog`, and the parts as children. */
export interface DialogProps extends UseDialogProps {
  /** The parts of the dialog: `DialogTrigger`, `DialogContent` and what goes inside it. */
  children?: ReactNode;
}

/**
 * The props a part passes to the element it renders through `render`. The ref is a callback, so it
 * fits any element.
 */
export type DialogPartRenderProps = HTMLAttributes<HTMLElement> & {
  ref?: RefCallback<HTMLElement>;
};

/** Typed as any element: `render` may change the element a part renders. */
interface DialogPartRef {
  /** The element rendered: the default one, or the one in `render`. */
  ref?: Ref<HTMLElement>;
}

interface DialogButtonProps extends DialogPartRef {
  /**
   * Whether the element rendered is a native `<button>`. Set it to `false` when `render` renders
   * another element, so the part adds `role="button"`, `tabIndex` and keyboard activation.
   *
   * @default true
   */
  nativeButton?: boolean;
}

/** Props of `DialogTrigger`: those of `Button`, plus `render`. */
export interface DialogTriggerProps extends Omit<ButtonProps, 'ref'>, DialogButtonProps {
  /**
   * The element to render instead of the `<button>`, such as a themed `Button`. An element gets the
   * trigger's props merged into its own; a function gets them to spread.
   */
  render?: RenderProp<DialogPartRenderProps>;
}

export type DialogContentProps = ComponentPropsWithRef<'div'>;

export interface DialogTitleProps extends Omit<ComponentPropsWithRef<'h2'>, 'ref'>, DialogPartRef {
  /**
   * The heading to render instead of the `<h2>`, such as `<h3 />` where the page outline needs
   * another level. An element gets the title's props merged into its own; a function gets them to
   * spread.
   */
  render?: RenderProp<DialogPartRenderProps>;
}

export interface DialogDescriptionProps
  extends Omit<ComponentPropsWithRef<'p'>, 'ref'>,
    DialogPartRef {
  /**
   * The element to render instead of the `<p>`, such as a `<div>` for a description with several
   * paragraphs. An element gets the description's props merged into its own; a function gets them to
   * spread.
   */
  render?: RenderProp<DialogPartRenderProps>;
}

/** Props of `DialogClose`: those of `Button`, plus `render`. */
export interface DialogCloseProps extends Omit<ButtonProps, 'ref'>, DialogButtonProps {
  /**
   * The element to render instead of the `<button>`, such as a themed `Button`. An element gets the
   * close button's props merged into its own; a function gets them to spread.
   */
  render?: RenderProp<DialogPartRenderProps>;
}
