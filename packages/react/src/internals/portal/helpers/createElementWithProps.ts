import { isDefinedAndNotNull } from '@/utils/assert/isDefinedAndNotNull';
import { isEventHandler } from '@/utils/assert/isEventHandler';

import { getEventName } from './getEventName';
import type { NoReservedPortalProps } from '../Portal.types';

export const createElementWithProps = (props: NoReservedPortalProps): HTMLElement => {
  const element = document.createElement('div');

  Object.entries(props).forEach(([propName, value]) => {
    if (isDefinedAndNotNull(value)) {
      if (isEventHandler(propName) && typeof value === 'function') {
        const eventName = getEventName(propName);
        element.addEventListener(eventName, value as EventListener);
      } else if (propName === 'style' && typeof value === 'object') {
        element.style = Object.entries(value).reduce(
          (acc, [attribute, cssValue]) => `${acc}${attribute}:${cssValue};`,
          '',
        );
      } else if (propName === 'className') {
        element.className = value as string;
      } else if (['string', 'number', 'boolean'].includes(typeof value)) {
        element.setAttribute(propName, value.toString());
      }
    }
  });

  return element;
};
