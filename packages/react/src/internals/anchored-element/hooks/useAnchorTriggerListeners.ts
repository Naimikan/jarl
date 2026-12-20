import { useCallback, useEffect } from 'react';

import { type AnimationState, AnimationStates } from '../../animation-state';
import { Positions, TriggerEvents } from '../constants';
import { useAnchoredContext } from './useAnchoredContext';
import type { AnchoredElementPosition } from '../types/AnchoredElement.types';

type EventHandlers = {
  [key: string]: EventListener;
};

export const useTriggerListeners = (): void => {
  const context = useAnchoredContext();
  const { animationState, interactive, disableBackgroundScroll, triggerEvents, show, hide } =
    context;

  const isCursorOutsideInteractiveArea = useCallback((event: MouseEvent) => {
    if (context.triggerElement && context.anchoredElement) {
      const { clientX, clientY, target } = event;
      const {
        top: triggerElementTop,
        left: triggerElementLeft,
        width: triggerElementWidth,
        height: triggerElementHeight,
      } = context.triggerElement.getBoundingClientRect();

      const {
        top: anchoredElementTop,
        left: anchoredElementLeft,
        width: anchoredElementWidth,
        height: anchoredElementHeight,
      } = context.anchoredElement.getBoundingClientRect();

      const currentPosition = context.position;

      const isCursorOverAnchoredElement = context.anchoredElement.contains(target as Node);

      // If the cursor is over anchoredElement, the cursor is not outside the interactiveArea
      if (isCursorOverAnchoredElement) {
        return false;
      }

      let exceededTop = false;
      let exceededBottom = false;
      let exceededLeft = false;
      let exceededRight = false;

      const topPositions: Partial<AnchoredElementPosition[]> = [
        Positions.top,
        Positions.topLeft,
        Positions.topRight,
      ];
      const bottomPositions: Partial<AnchoredElementPosition[]> = [
        Positions.bottom,
        Positions.bottomLeft,
        Positions.bottomRight,
      ];
      const leftPositions: Partial<AnchoredElementPosition[]> = [
        Positions.left,
        Positions.leftBottom,
        Positions.leftTop,
      ];
      const rightPositions: Partial<AnchoredElementPosition[]> = [
        Positions.right,
        Positions.rightBottom,
        Positions.rightTop,
      ];

      if (topPositions.includes(currentPosition)) {
        exceededTop = clientY < anchoredElementTop;
        exceededBottom = clientY - (triggerElementTop + triggerElementHeight) > 0;
        exceededLeft = triggerElementLeft - clientX > 0;
        exceededRight = clientX - (triggerElementLeft + triggerElementWidth) > 0;
      } else if (bottomPositions.includes(currentPosition)) {
        exceededTop = triggerElementTop - clientY > 0;
        exceededBottom = clientY > anchoredElementTop + anchoredElementHeight;
        exceededLeft = triggerElementLeft - clientX > 0;
        exceededRight = clientX - (triggerElementLeft + triggerElementWidth) > 0;
      } else if (leftPositions.includes(currentPosition)) {
        exceededTop = triggerElementTop - clientY > 0;
        exceededBottom = clientY - (triggerElementTop + triggerElementHeight) > 0;
        exceededLeft = clientX < anchoredElementLeft;
        exceededRight = clientX - (triggerElementLeft + triggerElementWidth) > 0;
      } else if (rightPositions.includes(currentPosition)) {
        exceededTop = triggerElementTop - clientY > 0;
        exceededBottom = clientY - (triggerElementTop + triggerElementHeight) > 0;
        exceededLeft = triggerElementLeft - clientX > 0;
        exceededRight = clientX > anchoredElementLeft + anchoredElementWidth;
      }

      return exceededTop || exceededBottom || exceededLeft || exceededRight;
    }

    return true;
  }, []);

  const onFocusHandler = useCallback(() => {
    if (context.triggerElement) {
      context.triggerElement.setAttribute('data-focused', 'true');
      show();
    }
  }, [show]);

  const onBlurHandler = useCallback(() => {
    if (context.triggerElement) {
      context.triggerElement.setAttribute('data-focused', 'false');
      hide();
    }
  }, [hide]);

  const onClickHandler = useCallback(() => {
    const openStates = [AnimationStates.opened, AnimationStates.opening] as Partial<
      AnimationState[]
    >;

    if (openStates.includes(animationState)) {
      hide();
    } else {
      show();
    }
  }, [animationState, show, hide]);

  const onHoverClickHandler = useCallback(() => {
    const openStates = [AnimationStates.opened, AnimationStates.opening] as Partial<
      AnimationState[]
    >;

    if (openStates.includes(animationState)) {
      hide();
    }
  }, [animationState, hide]);

  const onMouseEnterHandler = useCallback(() => {
    if (context.triggerElement) {
      context.triggerElement.setAttribute('data-hovered', 'true');
      show();
    }
  }, [show]);

  const onMouseMoveHandler = useCallback(
    (event: MouseEvent) => {
      if (context.triggerElement) {
        const eventTarget = event.target as Node;
        const isCursorOverTriggerElement = context.triggerElement.contains(eventTarget);

        if (!isCursorOverTriggerElement && isCursorOutsideInteractiveArea(event)) {
          context.triggerElement.setAttribute('data-hovered', 'false');
          document.removeEventListener('mousemove', onMouseMoveHandler);
          hide();
        }
      }
    },
    [hide, isCursorOutsideInteractiveArea],
  );

  const onMouseLeaveHandler = useCallback(
    (event: MouseEvent) => {
      if (context.triggerElement) {
        if (triggerEvents.includes(TriggerEvents.hover)) {
          if (interactive) {
            document.addEventListener('mousemove', onMouseMoveHandler);
            onMouseMoveHandler(event);
          } else {
            context.triggerElement.setAttribute('data-hovered', 'false');
            hide();
          }
        } else {
          context.triggerElement.setAttribute('data-hovered', 'false');
          hide();
        }
      }
    },
    [interactive, triggerEvents, hide, onMouseMoveHandler],
  );

  useEffect(() => {
    if (!context.triggerElement || triggerEvents.length === 0) {
      return;
    }

    const eventHandlers: EventHandlers = {};

    if (triggerEvents.includes(TriggerEvents.click)) {
      eventHandlers[TriggerEvents.click] = onClickHandler;
    }

    if (triggerEvents.includes(TriggerEvents.hover)) {
      eventHandlers.mouseenter = onMouseEnterHandler;
      eventHandlers.mouseleave = onMouseLeaveHandler as EventListener;
      eventHandlers.mousedown = onHoverClickHandler;
    }

    if (triggerEvents.includes(TriggerEvents.focus)) {
      eventHandlers.focus = onFocusHandler;
      eventHandlers.blur = onBlurHandler;
    }

    if (disableBackgroundScroll) {
      eventHandlers.blur = onBlurHandler;
    }

    Object.entries(eventHandlers).forEach(([eventName, listener]) => {
      context.triggerElement?.addEventListener(eventName, listener);
    });

    return () => {
      Object.entries(eventHandlers).forEach(([eventName, listener]) => {
        context.triggerElement?.removeEventListener(eventName, listener);
      });
    };
  }, [
    disableBackgroundScroll,
    triggerEvents,
    onClickHandler,
    onBlurHandler,
    onFocusHandler,
    onMouseEnterHandler,
    onMouseLeaveHandler,
    onHoverClickHandler,
  ]);
};
