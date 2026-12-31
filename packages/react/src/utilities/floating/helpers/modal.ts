import type { KeyboardEvent } from 'react';

import { containsComposed, getComposedParent } from '@/utils/dom/containsComposed';
import { getActiveElement } from '@/utils/dom/getActiveElement';
import { getComposedDescendants, isFocusable } from '@/utils/dom/getFocusableElements';
import { closeSelect, getOpenSelect } from '@/utils/dom/openSelect';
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
// scroll it. Safari does not, and does not let a script focus it either.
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
// browser moves the focus unless there is nothing left in that direction, or only scroll areas.
const trapFocus = (event: KeyboardEvent<HTMLElement>, element: HTMLElement) => {
  const active = getActiveElement(element.ownerDocument);

  // A dialog nested in the DOM inside another one has already handled this Tab. React also brings up
  // the keys of one that is inside through a portal, which are not this dialog's.
  if (event.key !== 'Tab' || event.defaultPrevented || !containsComposed(element, active)) {
    return;
  }

  const select = getOpenSelect(element.ownerDocument);
  const all = getComposedDescendants(element);
  const controls = all.filter(canTakeFocus);
  const stops = controls.filter((each) => each === getGroupStop(each, controls));
  // While the list of a `<select>` is open, the focus is on one of its options.
  const from = active?.closest('select') ?? active;
  // -1 on the dialog itself: before all of them.
  const position = all.indexOf(from as HTMLElement);
  const isLeft = (each: HTMLElement) =>
    each !== from && !isSameGroup(each, active) && all.indexOf(each) > position !== event.shiftKey;

  const left = stops.filter(isLeft);

  // With only scroll areas left, Safari would go past them and out of the dialog.
  if (left.some(isFocusable) || (stops.length > 0 && active?.matches(HAS_INNER_STOPS))) {
    return;
  }

  event.preventDefault();

  if (select) {
    closeSelect(select);
  }

  if (event.shiftKey) {
    left.reverse();
    stops.reverse();
  }

  // The rest of them, then around from the other end.
  [...left, ...stops].some(tryFocus);
};

export const modalBehavior: ModalBehavior = { activate: pushModal, trapFocus };
