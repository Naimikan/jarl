import { type RefObject, useEffect } from 'react';

// Consumers' bundlers replace `process.env.NODE_ENV`, so production builds drop the warning.
// biome-ignore lint/style/useNamingConvention: the name of the environment variable.
declare const process: { env: { NODE_ENV?: string } };

/** Warns in development when a `<fieldset>` mounts with no accessible name. */
export const useGroupNameWarning = (
  ref: RefObject<HTMLFieldSetElement | null>,
  component: 'FieldGroup' | 'RadioGroup' | null,
): void => {
  useEffect(() => {
    if (process.env.NODE_ENV === 'production' || !component) {
      return;
    }

    // The label of a Field is known in the next render. Once also in strict mode, which runs the effect twice.
    const timer = setTimeout(() => {
      const group = ref.current;

      // Out of the document, its label cannot be looked up.
      if (
        !group?.isConnected ||
        ['none', 'presentation'].includes(group.getAttribute('role') ?? '')
      ) {
        return;
      }

      const isNamed =
        ['aria-label', 'title'].some((name) => group.getAttribute(name)?.trim()) ||
        group
          .getAttribute('aria-labelledby')
          ?.split(/\s+/)
          .some((id) => id && (group.getRootNode() as Document | ShadowRoot).getElementById(id)) ||
        // The browser takes no other legend as the name.
        [...group.children].find(({ localName }) => localName === 'legend')?.hasChildNodes();

      if (!isNamed) {
        const advice =
          component === 'FieldGroup'
            ? 'Write a FieldLegend directly in it, or pass aria-label.'
            : 'Put it in a Field with a FieldLabel, or pass aria-label.';

        console.warn(
          `Jarl: a ${component} has no name, so a screen reader does not say what its controls are about. ${advice}`,
        );
      }
    });

    return () => clearTimeout(timer);
  }, [ref, component]);
};
