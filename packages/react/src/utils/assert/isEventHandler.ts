export const isEventHandler = (attributeName: string): boolean =>
  attributeName.length >= 2 && attributeName.startsWith('on');
