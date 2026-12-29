import type { Ref } from 'react';

/**
 * One callback ref that sets every ref given. It returns a cleanup, so React calls it instead of
 * calling the ref with `null`, and each ref is cleared the way it expects: its own cleanup, or `null`.
 */
export const composeRefs =
  <T>(...refs: (Ref<T> | undefined)[]): ((node: T | null) => () => void) =>
  (node) => {
    const cleanups = refs.map((ref) => {
      if (typeof ref === 'function') {
        const cleanup = ref(node);

        return typeof cleanup === 'function' ? cleanup : () => ref(null);
      }

      if (ref) {
        ref.current = node;

        return () => {
          ref.current = null;
        };
      }

      return undefined;
    });

    return () => {
      for (const cleanup of cleanups) {
        cleanup?.();
      }
    };
  };
