import type { KeyboardEvent } from 'react';

import { containsComposed, getComposedParent } from '@/utils/dom/containsComposed';
import { getActiveElement } from '@/utils/dom/getActiveElement';
import { getComposedDescendants, isFocusable } from '@/utils/dom/getFocusableElements';
import { getGroupStop, isSameGroup } from '@/utils/dom/radioGroup';
import { tryFocus } from '@/utils/dom/tryFocus';

import { pushModal } from './layerStack';
import type { ModalBehavior } from '../hooks/useFloating';

const isInert = (element: HTMLElement) => {
  let node: Node | null = element;

  while (node && !(node as HTMLElement).inert) {
    node = getComposedParent(node);
  }

  return node !== null;
};

const isReachable = (element: HTMLElement) =>
  !(element.getAttribute('tabindex')?.startsWith('-') || isInert(element)) &&
  (typeof element.checkVisibility !== 'function' ||
    element.checkVisibility({ visibilityProperty: true }));

// Chromium and Firefox stop at a scroll container with nothing to focus inside, so the keyboard can
// scroll it.
const isScrollArea = (element: HTMLElement) =>
  (element.scrollHeight > element.clientHeight || element.scrollWidth > element.clientWidth) &&
  /auto|scroll/.test(getComputedStyle(element).overflow) &&
  !getComposedDescendants(element).some((each) => isFocusable(each) && isReachable(each));

const canTakeFocus = (element: HTMLElement) =>
  (isFocusable(element) || isScrollArea(element)) && isReachable(element);

// Tab also moves between the parts of these, which a script cannot see.
const HAS_INNER_STOPS =
  'audio, video, [type="date"], [type="datetime-local"], [type="month"], [type="time"], [type="week"]';

// The rest of the page is inert, so Tab past the last control would leave for the browser's UI. The
// browser moves the focus unless there is nothing left in that direction.
const trapFocus = (event: KeyboardEvent<HTMLElement>, element: HTMLElement) => {
  const active = getActiveElement(element.ownerDocument);

  // A dialog nested in the DOM inside another one has already handled this Tab. React also brings up
  // the keys of one that is inside through a portal, which are not this dialog's.
  if (event.key !== 'Tab' || event.defaultPrevented || !containsComposed(element, active)) {
    return;
  }

  const all = getComposedDescendants(element);
  const controls = all.filter(canTakeFocus);
  const stops = controls.filter((each) => each === getGroupStop(each, controls));
  // -1 on the dialog itself: before all of them.
  const position = all.indexOf(active as HTMLElement);
  const isLeft = (each: HTMLElement) =>
    each !== active &&
    !isSameGroup(each, active) &&
    all.indexOf(each) > position !== event.shiftKey;

  if (stops.some(isLeft) || (stops.length > 0 && active?.matches(HAS_INNER_STOPS))) {
    return;
  }

  event.preventDefault();
  (event.shiftKey ? stops.reverse() : stops).some(tryFocus);
};

export const modalBehavior: ModalBehavior = { activate: pushModal, trapFocus };
