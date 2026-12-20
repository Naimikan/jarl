export const getEventName = (eventHandlerName: string): string =>
  eventHandlerName.substring(2).toLowerCase();
