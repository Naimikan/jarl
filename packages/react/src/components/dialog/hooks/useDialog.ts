'use client';

import { type MouseEvent, useEffect, useId, useState } from 'react';

import { modalBehavior } from '@/utilities/floating/helpers/modal';
import { useFloatingInternal } from '@/utilities/floating/hooks/useFloating';
import { createRefComposer, mergeProps } from '@/utils/react/mergeProps';
import type {
  FloatingOpenChangeDetails,
  FloatingUserProps,
} from '@/utilities/floating/types/Floating.types';

import type {
  DialogOpenChangeDetails,
  UseDialogProps,
  UseDialogReturn,
} from '../types/Dialog.types';

// Consumers' bundlers replace `process.env.NODE_ENV`, so production builds drop the warning.
// biome-ignore lint/style/useNamingConvention: the name of the environment variable.
declare const process: { env: { NODE_ENV?: string } };

/**
 * The behavior of a dialog with no markup and no styles, following the WAI-ARIA Dialog pattern. Spread
 * `getDialogProps()` on the dialog element, `getTitleProps()` on its heading and `getTriggerProps()`
 * on the button that opens it.
 *
 * The dialog is a `popover="manual"` shown in the browser's top layer, on the stack `useFloating`
 * shares: Escape closes only the one on top, and a press outside closes one modal dialog at a time.
 * A modal dialog (the default) makes the rest of the page inert, stops it from scrolling and keeps Tab
 * inside. Its backdrop is the element's `::backdrop`.
 *
 * @example
 * const { getCloseProps, getDialogProps, getTitleProps, getTriggerProps } = useDialog();
 *
 * return (
 *   <>
 *     <button type="button" {...getTriggerProps()}>Delete</button>
 *     <div {...getDialogProps()}>
 *       <h2 {...getTitleProps()}>Delete the file?</h2>
 *       <button type="button" {...getCloseProps()}>Cancel</button>
 *     </div>
 *   </>
 * );
 *
 * @see https://naimikan.github.io/jarl/docs/components/dialog
 */
export const useDialog = (props: UseDialogProps = {}): UseDialogReturn => {
  const {
    defaultOpen = false,
    id: idProp,
    initialFocus = 'first',
    modal: modalProp = true,
    onOpenChange,
    open: openProp,
    role = 'dialog',
    ...floatingOptions
  } = props;

  const alert = role === 'alertdialog';
  const modal = alert || modalProp;
  const { closeOnOutsidePress = !alert } = props;

  const generatedId = useId();
  const id = idProp ?? generatedId;
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;

  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const open = openProp ?? uncontrolledOpen;

  const [element, setElement] = useState<HTMLElement | null>(null);
  const [title, setTitle] = useState<HTMLElement | null>(null);
  const [description, setDescription] = useState<HTMLElement | null>(null);
  const [composeElementRef] = useState(() => createRefComposer(setElement));
  const [composeTitleRef] = useState(() => createRefComposer(setTitle));
  const [composeDescriptionRef] = useState(() => createRefComposer(setDescription));

  const requestOpenChange = (next: boolean, details: DialogOpenChangeDetails) => {
    if (openProp === undefined) {
      setUncontrolledOpen(next);
    }

    onOpenChange?.(next, details);
  };

  const floating = useFloatingInternal(
    {
      ...floatingOptions,
      closeOnOutsidePress,
      id,
      initialFocus,
      lockScroll: modal,
      onOpenChange: (next: boolean, details: FloatingOpenChangeDetails) =>
        requestOpenChange(next, details),
      open,
    },
    { isControlled: openProp !== undefined, modal: modal ? modalBehavior : undefined },
  );

  useEffect(() => {
    if (process.env.NODE_ENV === 'production' || !(open && element)) {
      return;
    }

    // A title that mounts as the dialog opens is known in the next render.
    const timer = setTimeout(() => {
      if (
        !(title || element.hasAttribute('aria-label') || element.hasAttribute('aria-labelledby'))
      ) {
        console.warn(
          'Jarl: a dialog needs an accessible name. Spread getTitleProps() on its heading (DialogTitle does it) or pass aria-label.',
        );
      }

      if (alert && !(description || element.hasAttribute('aria-describedby'))) {
        console.warn(
          'Jarl: an alert dialog needs a description of its message. Spread getDescriptionProps() on it (DialogDescription does it) or pass aria-describedby.',
        );
      }
    });

    return () => clearTimeout(timer);
  }, [open, element, title, description, alert]);

  return {
    getCloseProps: <P extends FloatingUserProps>(user?: P) =>
      mergeProps(user, {
        onClick: (event: MouseEvent<HTMLElement>) =>
          requestOpenChange(false, { event: event.nativeEvent, reason: 'close-press' }),
      }),
    getDescriptionProps: <P extends FloatingUserProps>(user?: P) =>
      mergeProps(user, { id: descriptionId, ref: composeDescriptionRef(user?.ref) }),
    getDialogProps: <P extends FloatingUserProps>(user?: P) =>
      mergeProps(user, {
        ...floating.getFloatingProps({ ref: composeElementRef(user?.ref) }),
        ...(description ? { 'aria-describedby': descriptionId } : {}),
        ...(title ? { 'aria-labelledby': titleId } : {}),
        ...(modal ? { 'aria-modal': true as const, 'data-modal': '' as const } : {}),
        role,
      }),
    getTitleProps: <P extends FloatingUserProps>(user?: P) =>
      mergeProps(user, { id: titleId, ref: composeTitleRef(user?.ref) }),
    getTriggerProps: <P extends FloatingUserProps>(user?: P) =>
      mergeProps(user, {
        ...floating.getTriggerProps({ ref: user?.ref }),
        'aria-controls': id,
        'aria-expanded': open,
        'aria-haspopup': 'dialog' as const,
        onClick: (event: MouseEvent<HTMLElement>) =>
          requestOpenChange(!open, { event: event.nativeEvent, reason: 'trigger-press' }),
      }),
    open,
    setOpen: (next: boolean) => requestOpenChange(next, { reason: 'programmatic' }),
  };
};
