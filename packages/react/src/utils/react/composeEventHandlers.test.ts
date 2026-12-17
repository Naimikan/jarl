import { describe, expect, it, vi } from 'vitest';

import { composeEventHandlers } from './composeEventHandlers';

const createEvent = () => {
  const event = { defaultPrevented: false };

  return event;
};

describe('composeEventHandlers', () => {
  it('runs the consumer handler first and then the internal one', () => {
    const calls: string[] = [];
    const handler = composeEventHandlers(
      () => calls.push('consumer'),
      () => calls.push('internal'),
    );

    handler(createEvent());

    expect(calls).toEqual(['consumer', 'internal']);
  });

  it('skips the internal handler when the consumer calls preventDefault', () => {
    const internal = vi.fn();
    const handler = composeEventHandlers((event: { defaultPrevented: boolean }) => {
      event.defaultPrevented = true;
    }, internal);

    handler(createEvent());

    expect(internal).not.toHaveBeenCalled();
  });

  it('works without a consumer handler', () => {
    const internal = vi.fn();

    composeEventHandlers(undefined, internal)(createEvent());

    expect(internal).toHaveBeenCalledTimes(1);
  });
});
