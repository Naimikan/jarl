/**
 * Calls `done` once the animations and transitions running on the element have finished, or right away
 * (on a microtask) when there are none: no CSS loaded, reduced motion... Animations of its children
 * are not awaited, and neither are infinite ones, so a spinner inside does not keep it open.
 * Returns a function that cancels the wait.
 */
export const waitForAnimations = (element: HTMLElement, done: () => void): (() => void) => {
  let cancelled = false;

  const animations = (
    typeof element.getAnimations === 'function' ? element.getAnimations() : []
  ).filter((animation) => animation.effect?.getComputedTiming().endTime !== Infinity);

  // `finished` rejects when an animation is cancelled (its styles changed again): that still ends it.
  Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
    if (!cancelled) {
      done();
    }
  });

  return () => {
    cancelled = true;
  };
};
