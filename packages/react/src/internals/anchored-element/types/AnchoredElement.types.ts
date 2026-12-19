import type { ReactElement, ReactNode, Ref } from 'react';

import type { AnimationState } from '../../animation-state';
import type { AppendTo } from '../../portal/Portal.types';
import type { Positions, TriggerEvents } from '../constants';

export type AnchoredElementTriggerEvent = (typeof TriggerEvents)[keyof typeof TriggerEvents];
export type AnchoredElementPosition = (typeof Positions)[keyof typeof Positions];

export type ElementWithRef = ReactElement<Record<string, unknown>> & {
  ref?: Ref<HTMLElement | null>;
};

export type AnchoredElementCustomOnEscapePropParams = {
  hide?: () => void;
  anchoredElement?: HTMLElement | null;
  animationState?: AnimationState;
};

export type AnchoredElementCustomOnClickOutsidePropParams = {
  hide?: () => void;
  anchoredElement?: HTMLElement | null;
  animationState?: AnimationState;
};

export interface AnchoredElementProps {
  allowedPositions?: Partial<AnchoredElementPosition[]>;
  appendTo?: AppendTo;
  arrowClassName?: string;
  avoidCloseOnClickOutside?: boolean;
  avoidCloseOnEscape?: boolean;
  avoidPositionRecalculation?: boolean;
  boundary?: HTMLElement | null;
  children: ReactElement<Record<string, unknown>>;
  className?: string;
  content: ReactNode;
  contentClassName?: string;
  delay?: number | [number, number];
  disableBackgroundScroll?: boolean;
  disabled?: boolean;
  disabledTrigger?: boolean;
  forceOpenEvenNotFit?: boolean;
  interactive?: boolean;
  onClickOutside?: (params?: AnchoredElementCustomOnClickOutsidePropParams) => void;
  onClosed?: () => void;
  onEscape?: (params?: AnchoredElementCustomOnEscapePropParams) => void;
  onOpened?: () => void;
  onPositionChanged?: (newPosition: AnchoredElementPosition) => void;
  onStartClose?: () => void;
  onStartOpen?: () => void;
  opened?: boolean;
  position?: AnchoredElementPosition;
  sameWithAsTrigger?: boolean;
  triggerEvents?: AnchoredElementTriggerEvent | AnchoredElementTriggerEvent[];
  withArrow?: boolean;
}

type AnchoredElementPropsToContext = Pick<
  AnchoredElementProps,
  | 'allowedPositions'
  | 'appendTo'
  | 'arrowClassName'
  | 'avoidPositionRecalculation'
  | 'boundary'
  | 'className'
  | 'contentClassName'
  | 'disableBackgroundScroll'
  | 'disabled'
  | 'disabledTrigger'
  | 'forceOpenEvenNotFit'
  | 'interactive'
  | 'sameWithAsTrigger'
  | 'onClosed'
  | 'onOpened'
  | 'withArrow'
>;

export type AnchoredElementContextType = AnchoredElementPropsToContext & {
  id: string;
  contentId: string;
  triggerId: string;
  get triggerElement(): HTMLElement | null;
  set triggerElement(value: HTMLElement | null);
  get anchoredElement(): HTMLElement | null;
  set anchoredElement(value: HTMLElement | null);
  get anchoredElementContent(): HTMLElement | null;
  set anchoredElementContent(newValue: HTMLElement | null);
  get arrowElement(): HTMLDivElement | null;
  set arrowElement(newValue: HTMLDivElement | null);
  get position(): AnchoredElementPosition;
  set position(value: AnchoredElementPosition);
  get isHiddingAnimation(): boolean;
  set isHiddingAnimation(newValue: boolean);
  get isShowingAnimation(): boolean;
  set isShowingAnimation(newValue: boolean);
  delay: { start: number; end: number };
  triggerEvents: AnchoredElementTriggerEvent[];
  animationState: AnimationState;
  show: () => void;
  hide: () => void;
  setAnimationState: (animationState: AnimationState) => void;
};
