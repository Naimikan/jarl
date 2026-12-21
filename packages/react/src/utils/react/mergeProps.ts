import type { CSSProperties, Ref, RefCallback } from 'react';

import { composeEventHandlers } from './composeEventHandlers';
import { composeRefs } from './composeRefs';

type Props = Record<string, unknown> & { ref?: Ref<HTMLElement>; style?: CSSProperties };

const isHandler = (key: string, value: unknown): value is (event: Event) => void =>
  /^on[A-Z]/.test(key) && typeof value === 'function';

/**
 * Merges the consumer's props with the hook's: the consumer's handlers run first and can stop the
 * hook's with `event.preventDefault()`, the styles are merged with the hook's winning, and for anything
 * else the hook's value wins. A hook that sets `ref` composes the consumer's itself; otherwise the
 * consumer's is kept.
 */
export const mergeProps = <User extends object, Hook extends Props>(
  userProps: User | undefined,
  hook: Hook,
): Omit<User, keyof Hook> & Hook => {
  if (!userProps) {
    return hook as Omit<User, keyof Hook> & Hook;
  }

  const user = userProps as Props;
  const { ref, ...rest } = user;
  const merged: Props = 'ref' in hook || !ref ? { ...rest, ...hook } : { ...rest, ref, ...hook };

  for (const [key, value] of Object.entries(hook)) {
    const own = user[key];

    if (isHandler(key, value) && typeof own === 'function') {
      merged[key] = composeEventHandlers(own as (event: Event) => void, value);
    }
  }

  if (user.style && hook.style) {
    merged.style = { ...user.style, ...hook.style };
  }

  return merged as Omit<User, keyof Hook> & Hook;
};

/**
 * A ref composer for one of the hook's elements: the same consumer ref always gets the same callback,
 * so React does not detach and attach the element on every render.
 */
export const createRefComposer = (own: RefCallback<HTMLElement>) => {
  const composed = new WeakMap<object, RefCallback<HTMLElement>>();

  return (user: Ref<HTMLElement> | undefined): RefCallback<HTMLElement> => {
    if (!user) {
      return own;
    }

    let ref = composed.get(user);

    if (!ref) {
      ref = composeRefs(own, user);
      composed.set(user, ref);
    }

    return ref;
  };
};
