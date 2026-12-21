'use client';

import { type ReactNode, useCallback, useRef } from 'react';

import { hasBlockingLayers } from '@/components/floating/helpers/layerStack';
import type { JarlComponent } from '@/utils/types/types';

import { useClickOutside } from '../../../hooks/useClickOutside';
import { useEscape } from '../../../hooks/useEscape';
import { useFocusTrap } from '../../../hooks/useFocusTrap';
import { type AnimationState, AnimationStates } from '../../../internals/animation-state';
import { Portal } from '../../../internals/portal';
import { withClassName } from '../../../utils/css/withClassName';
import { useInert } from '../hooks/useInert';
import { useModalContext } from '../hooks/useModalContext';

import './Content.styles.css';

export interface ContentProps {
  children: ReactNode;
  className?: string;
}

export const Content: JarlComponent<ContentProps> = ({ className, children }) => {
  const {
    appendTo,
    titleId,
    contentId,
    role,
    align,
    justify,
    animationState,
    avoidCloseOnClickOutside,
    avoidCloseOnEscape,
    id,
    initialFocusRef,
    restoreToTriggerFocusRef,
    className: classNameProp,
    setAnimationState,
    onOpened,
    onClosed,
    onCloseRequested,
    onEscape: onEscapeProp,
    onClickOutside: onClickOutsideProp,
  } = useModalContext();

  const modalPortalRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  const openStatesRef = useRef([AnimationStates.opened, AnimationStates.opening] as Partial<
    AnimationState[]
  >);

  const isOpened = openStatesRef.current.includes(animationState);

  const onAnimationEnd = useCallback(() => {
    if (animationState === AnimationStates.opening) {
      setAnimationState(AnimationStates.opened);

      onOpened?.();
    } else if (animationState === AnimationStates.closing) {
      restoreToTriggerFocusRef.current?.focus();

      setAnimationState(AnimationStates.closed);

      onClosed?.();
    }
  }, [animationState, onClosed, onOpened, restoreToTriggerFocusRef, setAnimationState]);

  const closeCallback = useCallback(() => {
    if (isOpened) {
      const existNestedDialog = modalRef.current?.querySelector(
        `[role="dialog"]:not([id="${contentId}"]), [role="alertdialog"]:not([id="${contentId}"])`,
      );

      if (!existNestedDialog) {
        onCloseRequested();
      }
    }
  }, [contentId, isOpened, onCloseRequested]);

  const onEscape = useCallback(
    (event: KeyboardEvent) => {
      // A floating element is open, maybe one that does not close on Escape: it goes first.
      if (hasBlockingLayers()) {
        return;
      }

      if (onEscapeProp) {
        onEscapeProp({ animationState, event });
      } else {
        closeCallback();
      }
    },
    [onEscapeProp, animationState, closeCallback],
  );

  const onClickOutside = useCallback(
    (event: MouseEvent | TouchEvent) => {
      if (hasBlockingLayers()) {
        return;
      }

      if (onClickOutsideProp) {
        onClickOutsideProp({ animationState, event });
      } else {
        closeCallback();
      }
    },
    [onClickOutsideProp, animationState, closeCallback],
  );

  useClickOutside({
    callback: onClickOutside,
    disabled: avoidCloseOnClickOutside,
    rootElement: modalRef.current,
  });

  useEscape({ callback: onEscape, disabled: avoidCloseOnEscape });

  useInert({
    isOpened,
    modalElement: modalPortalRef.current,
  });

  useFocusTrap({
    initialFocusedElement: initialFocusRef,
    rootElement: modalPortalRef,
  });

  return (
    <Portal
      appendTo={appendTo}
      className={withClassName('jarl-modal', classNameProp)}
      data-align={align}
      data-justify={justify}
      data-state={animationState}
      id={id}
      onAnimationEnd={onAnimationEnd}
      ref={modalPortalRef}
    >
      {/* biome-ignore lint/a11y/useAriaPropsSupportedByRole: aria-modal is valid for dialog and alertdialog roles */}
      <div
        aria-labelledby={titleId}
        aria-modal="true"
        className={withClassName('jarl-modal__content', className)}
        id={contentId}
        ref={modalRef}
        role={role}
        tabIndex={-1}
      >
        {children}
      </div>
    </Portal>
  );
};

Content.displayName = 'Jarl.Modal.Content';
