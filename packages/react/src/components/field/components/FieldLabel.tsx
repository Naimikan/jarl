'use client';

import { useEffect } from 'react';

import { withClassName } from '@/utils/css/withClassName';
import type { JarlComponent } from '@/utils/types/types';

import { useFieldPart } from '../hooks/useFieldPart';
import type { FieldLabelProps } from '../types/Field.types';

// Consumers' bundlers replace `process.env.NODE_ENV`, so production builds drop the warnings.
// biome-ignore lint/style/useNamingConvention: the name of the environment variable.
declare const process: { env: { NODE_ENV?: string } };

/**
 * The name of the control of a `Field`: a `<label>` with the `jarl-field-label` class.
 *
 * @example
 * <FieldLabel>Email</FieldLabel>
 */
export const FieldLabel: JarlComponent<FieldLabelProps> = ({
  className,
  htmlFor,
  id: ownId,
  ...props
}) => {
  const { field, id } = useFieldPart('FieldLabel', 'label', ownId);
  const { controlId, isConnected, isReady } = field;

  useEffect(() => {
    if (process.env.NODE_ENV === 'production' || !isReady) {
      return;
    }

    // A control that mounts later in the same update is known in the next render.
    const timer = setTimeout(() => {
      const label = document.getElementById(id) as HTMLLabelElement | null;
      const isLoose = (control: Element) =>
        // The ones in a dialog or in an addon are apart on purpose.
        control.closest('[popover]') === label?.closest('[popover]') &&
        !control.closest('.jarl-input-group-addon') &&
        // A FieldGroup in the Field warns by itself.
        control.closest('.jarl-field-group') === label?.closest('.jarl-field-group');
      const loose =
        !(isConnected || htmlFor) &&
        [
          ...(label
            ?.closest('.jarl-field')
            ?.querySelectorAll('input:not([type="hidden"]), select, textarea') ?? []),
        ].find(isLoose);

      if (loose) {
        console.warn(
          `Jarl: the <${loose.localName}> in a Field is not connected to its label, its description and its error. Use a Jarl control, or spread useField() on yours.`,
        );
      }

      if (((label?.control as HTMLInputElement | null)?.labels?.length ?? 0) > 1) {
        console.warn(
          'Jarl: the control of a Field has two labels, and a screen reader reads both. Leave out the FieldLabel, or the text inside the Checkbox, the Radio or the Switch.',
        );
      }
    });

    return () => clearTimeout(timer);
  }, [isReady, isConnected, id, htmlFor]);

  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: `htmlFor` is the id of the control of the Field.
    <label
      className={withClassName('jarl-field-label', className)}
      htmlFor={htmlFor ?? controlId}
      {...props}
      id={id}
    />
  );
};

FieldLabel.displayName = 'Jarl.FieldLabel';
