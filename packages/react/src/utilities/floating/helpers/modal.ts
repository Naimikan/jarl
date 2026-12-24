import type { KeyboardEvent } from 'react';

import { getActiveElement } from '@/utils/dom/getActiveElement';
import { getFocusableElements } from '@/utils/dom/getFocusableElements';

import { pushModal } from './layerStack';
import type { ModalBehavior } from '../hooks/useFloating';

const canTakeFocus = (element: HTMLElement) =>
  element.tabIndex >= 0 &&
  !element.closest('[inert]') &&
  (typeof element.checkVisibility !== 'function' || element.checkVisibility());

const isRadio = (element: HTMLElement): element is HTMLInputElement =>
  (element as HTMLInputElement).type === 'radio' && (element as HTMLInputElement).name !== '';

// Tab stops once in a radio group: on the checked radio, or on the first one when none is.
const isTabStop = (element: HTMLElement, controls: HTMLElement[]) => {
  if (!isRadio(element)) {
    return true;
  }

  const group = controls.filter(
    (each) => isRadio(each) && each.name === element.name && each.form === element.form,
  ) as HTMLInputElement[];

  return element === (group.find((radio) => radio.checked) ?? group[0]);
};

// The rest of the page is inert, so Tab past the last control would leave for the browser's UI.
const trapFocus = (event: KeyboardEvent<HTMLElement>, element: HTMLElement) => {
  // A dialog nested in the DOM inside another one has already handled this Tab.
  if (event.key !== 'Tab' || event.defaultPrevented) {
    return;
  }

  const candidates = Array.from(getFocusableElements(element)).filter(canTakeFocus);
  const controls = candidates.filter((each) => isTabStop(each, candidates));
  const first = controls[0];
  const last = controls[controls.length - 1];
  const active = getActiveElement(element.ownerDocument);

  if (!(first && last)) {
    event.preventDefault();
  } else if (event.shiftKey && (active === first || active === element)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
};

export const modalBehavior: ModalBehavior = { activate: pushModal, trapFocus };
