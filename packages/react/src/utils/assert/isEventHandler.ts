export const isEventHandler = (attributeName: string) =>
  attributeName.length >= 2 && attributeName.startsWith('on');
