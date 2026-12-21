import { describe, expect, it, vi } from 'vitest';

import { mergeProps } from './mergeProps';

const clickEvent = () => ({ defaultPrevented: false, preventDefault() {} }) as unknown as Event;

describe('mergeProps', () => {
  it('returns the hook props when there are no user props', () => {
    const hook = { id: 'a' };

    expect(mergeProps(undefined, hook)).toBe(hook);
  });

  it('runs the user handler first, then the hook handler', () => {
    const order: string[] = [];
    const merged = mergeProps(
      { onClick: () => order.push('user') },
      { onClick: (_event: Event) => order.push('hook') },
    );

    merged.onClick(clickEvent());

    expect(order).toEqual(['user', 'hook']);
  });

  it('skips the hook handler when the user handler prevents the default', () => {
    const hookClick = vi.fn();
    const merged = mergeProps(
      { onClick: (event: Event) => Object.assign(event, { defaultPrevented: true }) },
      { onClick: hookClick },
    );

    merged.onClick(clickEvent());

    expect(hookClick).not.toHaveBeenCalled();
  });

  it('merges the styles, with the hook winning', () => {
    const merged = mergeProps(
      { style: { color: 'red', display: 'block' } },
      { style: { color: 'blue' } },
    );

    expect(merged.style).toEqual({ color: 'blue', display: 'block' });
  });

  it('keeps the user props the hook does not set, and lets the hook win the rest', () => {
    const merged = mergeProps({ id: 'user', title: 'Title' }, { id: 'hook' });

    expect(merged).toEqual({ id: 'hook', title: 'Title' });
  });

  it('keeps the user ref when the hook sets none', () => {
    const ref = () => undefined;

    expect(mergeProps({ ref, title: 'Title' }, {})).toEqual({ ref, title: 'Title' });
  });

  it('takes the hook ref when it sets one, which composes the user ref itself', () => {
    const hookRef = () => undefined;

    expect(mergeProps({ ref: () => undefined }, { ref: hookRef }).ref).toBe(hookRef);
  });
});
