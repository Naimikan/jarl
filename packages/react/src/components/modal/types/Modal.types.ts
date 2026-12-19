import type { ReactNode } from 'react';

import type { AnimationState } from '../../../internals/animation-state';
import type { AppendTo } from '../../../internals/portal';
import type { Positions } from '../constants';

export type ModalPosition = (typeof Positions)[keyof typeof Positions];

export type DialogRole = 'dialog' | 'alertdialog';

export type ModalCustomOnEscapePropParams = {
  animationState?: AnimationState;
  event?: KeyboardEvent;
};

export type ModalCustomOnClickOutsidePropParams = {
  animationState?: AnimationState;
  event?: MouseEvent | TouchEvent;
};

export interface ModalProps {
  align?: ModalPosition;
  appendTo?: AppendTo;
  avoidCloseOnClickOutside?: boolean;
  avoidCloseOnEscape?: boolean;
  children: ReactNode;
  className?: string;
  endFocusRef?: React.RefObject<HTMLElement | null>;
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  justify?: ModalPosition;
  onClickOutside?: (params?: ModalCustomOnClickOutsidePropParams) => void;
  onClosed?: () => void;
  onCloseRequested: () => void;
  onEscape?: (params?: ModalCustomOnEscapePropParams) => void;
  onOpened?: () => void;
  opened: boolean;
  role?: DialogRole;
}

type ModalPropsToContext = Pick<
  ModalProps,
  | 'appendTo'
  | 'className'
  | 'onCloseRequested'
  | 'onClosed'
  | 'onOpened'
  | 'onClickOutside'
  | 'onEscape'
  | 'initialFocusRef'
>;

export type ModalContextType = ModalPropsToContext & {
  id: string;
  titleId: string;
  contentId: string;
  backdropId: string;
  animationState: AnimationState;
  setAnimationState: (newAnimationState: AnimationState) => void;
  role: DialogRole;
  justify: ModalPosition;
  align: ModalPosition;
  avoidCloseOnClickOutside: boolean;
  avoidCloseOnEscape: boolean;
  restoreToTriggerFocusRef: React.RefObject<HTMLElement | null>;
};
