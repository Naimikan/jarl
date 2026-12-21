import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { composeRefs } from './composeRefs';

describe('composeRefs', () => {
  it('sets object and callback refs, and clears them on cleanup', () => {
    const object = createRef<HTMLElement>();
    const callback = vi.fn();
    const node = document.createElement('div');

    const cleanup = composeRefs(object, callback, undefined)(node);

    expect(object.current).toBe(node);
    expect(callback).toHaveBeenLastCalledWith(node);

    if (typeof cleanup === 'function') {
      cleanup();
    }

    expect(object.current).toBeNull();
    expect(callback).toHaveBeenLastCalledWith(null);
  });

  it('runs the cleanup a callback ref returns instead of calling it with null', () => {
    const cleanupOfRef = vi.fn();
    const callback = vi.fn(() => cleanupOfRef);

    const cleanup = composeRefs(callback)(document.createElement('div'));

    if (typeof cleanup === 'function') {
      cleanup();
    }

    expect(cleanupOfRef).toHaveBeenCalledOnce();
    expect(callback).toHaveBeenCalledOnce();
  });
});
