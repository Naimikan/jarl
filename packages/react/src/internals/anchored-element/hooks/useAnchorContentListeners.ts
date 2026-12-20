import { useCallback, useEffect } from 'react';

import { isNull } from '../../../utils/assert/isNull';
import { getScrollableContainersByElement } from '../../../utils/dom/getScrollableContainersByElement';
import { type AnimationState, AnimationStates } from '../../animation-state';
import { TriggerEvents } from '../constants';
import { getPosition } from '../helpers/get-position';
import { useAnchoredContext } from './useAnchoredContext';

export const useContentListeners = (): void => {
  const context = useAnchoredContext();
  const {
    allowedPositions,
    appendTo,
    disabled,
    disableBackgroundScroll,
    animationState,
    boundary,
    position,
    sameWithAsTrigger,
    triggerEvents,
    forceOpenEvenNotFit,
    avoidPositionRecalculation,
    hide,
    setAnimationState,
  } = context;

  const updatePosition = useCallback(() => {
    if (context.anchoredElement && context.triggerElement && context.anchoredElementContent) {
      const currentAnimationState = context.anchoredElementContent.dataset.state as AnimationState;

      const openStates = [AnimationStates.opened, AnimationStates.opening] as Partial<
        AnimationState[]
      >;

      const closeStates = [AnimationStates.closed, AnimationStates.closing] as Partial<
        AnimationState[]
      >;

      const {
        top,
        left,
        width,
        position: finalPosition,
        lastVisiblePosition,
        shouldHide,
      } = getPosition({
        anchoredElement: context.anchoredElement,
        anchoredElementContent: context.anchoredElementContent,
        triggerElement: context.triggerElement,
        position,
        sameWithAsTrigger,
        boundary,
        arrowElement: context.arrowElement,
        avoidPositionRecalculation,
        allowedPositions,
        forceOpenEvenNotFit,
        withAppendTo: !!appendTo,
      });

      if (shouldHide) {
        if (
          triggerEvents.includes(TriggerEvents.manual) ||
          isNull(top) ||
          isNull(left) ||
          isNull(width)
        ) {
          context.anchoredElement.style.visibility = 'hidden';
          context.anchoredElement.style.top = '0';
          context.anchoredElement.style.left = '0';
        } else if (openStates.includes(currentAnimationState)) {
          // If the anchoredElement is opened or opening, we can start the closing animation
          hide();
        } else {
          context.isHiddingAnimation = false;

          // If not, we force the closed state
          setAnimationState(AnimationStates.closed);
        }
      } else {
        const hasTopChanged = parseInt(context.anchoredElement.style.top, 10) !== top;
        const hasLeftChanged = parseInt(context.anchoredElement.style.left, 10) !== left;
        const hasWidthChanged = parseInt(context.anchoredElement.style.width, 10) !== width;
        const hasPositionChanged =
          context.anchoredElementContent.dataset.position !== finalPosition;
        const hasLastPositionChanged =
          context.anchoredElementContent.dataset.lastVisiblePosition !== lastVisiblePosition;

        if (
          hasTopChanged ||
          hasLeftChanged ||
          hasPositionChanged ||
          hasWidthChanged ||
          hasLastPositionChanged
        ) {
          context.anchoredElement.style.visibility = 'visible';
        }

        if (hasTopChanged || hasLeftChanged) {
          context.anchoredElement.style.transform = `translate3d(${left}px, ${top}px, 0px)`;
        }

        if (hasPositionChanged) {
          context.anchoredElementContent.dataset.position = finalPosition;

          if (context.arrowElement) {
            context.arrowElement.dataset.position = finalPosition;
          }
        }

        if (lastVisiblePosition && hasLastPositionChanged) {
          context.anchoredElementContent.dataset.lastVisiblePosition = lastVisiblePosition;
        }

        if (sameWithAsTrigger && hasWidthChanged) {
          context.anchoredElement.style.width = `${width}px`;
        }

        if (closeStates.includes(currentAnimationState) && !context.isHiddingAnimation) {
          context.isShowingAnimation = true;
          context.anchoredElementContent.setAttribute('data-state', AnimationStates.opening);
          setAnimationState(AnimationStates.opening);
        }
      }
    }
  }, [
    appendTo,
    boundary,
    position,
    sameWithAsTrigger,
    avoidPositionRecalculation,
    allowedPositions,
    forceOpenEvenNotFit,
    triggerEvents,
    hide,
    setAnimationState,
  ]);

  useEffect(() => {
    const openStates = [AnimationStates.opened, AnimationStates.opening] as Partial<
      AnimationState[]
    >;

    if (openStates.includes(animationState)) {
      if (disabled) {
        hide();
      } else {
        updatePosition();
      }
    }
  }, [disabled, animationState, updatePosition, hide]);

  useEffect(() => {
    const scrollableContainers = getScrollableContainersByElement(context.triggerElement);

    const resizeObserver = new ResizeObserver(() => {
      let shouldReposition = true;

      if (context.anchoredElementContent) {
        const isClosing = context.anchoredElementContent.dataset.state === AnimationStates.closing;
        const isOpening = context.anchoredElementContent.dataset.state === AnimationStates.opening;

        // In case that the element is resizing and the anchored element is closing or opening, we should avoid a reposition
        if (isClosing || isOpening) {
          shouldReposition = false;
        }
      }

      if (shouldReposition) {
        updatePosition();
      }
    });

    const openStates = [AnimationStates.opened, AnimationStates.opening] as Partial<
      AnimationState[]
    >;

    if (openStates.includes(animationState) && context.triggerElement) {
      resizeObserver.observe(context.triggerElement);

      if (context.anchoredElementContent) {
        resizeObserver.observe(context.anchoredElementContent);
      }

      scrollableContainers.forEach((eachContainer) => {
        eachContainer.addEventListener('scroll', updatePosition);
        eachContainer.addEventListener('resize', updatePosition);
      });

      window.addEventListener('scroll', updatePosition);
      window.addEventListener('resize', updatePosition);
    }

    return () => {
      if (context.triggerElement) {
        resizeObserver.unobserve(context.triggerElement);
      }

      if (context.anchoredElementContent) {
        resizeObserver.unobserve(context.anchoredElementContent);
      }

      scrollableContainers.forEach((eachContainer) => {
        eachContainer.removeEventListener('scroll', updatePosition);
        eachContainer.removeEventListener('resize', updatePosition);
      });

      window.removeEventListener('scroll', updatePosition);
      window.removeEventListener('resize', updatePosition);
    };
  }, [animationState, disableBackgroundScroll, updatePosition]);
};
