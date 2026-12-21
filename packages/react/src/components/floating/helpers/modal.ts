import type { KeyboardEvent } from 'react';

import { getActiveElement } from '@/utils/dom/getActiveElement';
import { getFocusableElements } from '@/utils/dom/getFocusableElements';

import { pushModal } from './layerStack';
import type { ModalBehavior } from '../hooks/useFloating';

const canTakeFocus = (element: HTMLElement) =>
  element.tabIndex >= 0 &&
  !element.closest('[inert]') &&
  (typeof element.checkVisibility !== 'function' || element.checkVisibility());

// The rest of the page is inert, so Tab past the last control would leave for the browser's UI.
const trapFocus = (event: KeyboardEvent<HTMLElement>, element: HTMLElement) => {
  // A dialog nested in the DOM inside another one has already handled this Tab.
  if (event.key !== 'Tab' || event.defaultPrevented) {
    return;
  }

  const controls = Array.from(getFocusableElements(element)).filter(canTakeFocus);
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
