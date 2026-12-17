export const composeEventHandlers =
  <E extends { defaultPrevented: boolean }>(
    userHandler: ((event: E) => void) | undefined,
    internalHandler: (event: E) => void,
  ) =>
  (event: E): void => {
    userHandler?.(event);

    if (!event.defaultPrevented) {
      internalHandler(event);
    }
  };
