'use client';

import { useContext, useEffect } from 'react';

import { withClassName } from '@/utils/css/withClassName';
import type { JarlComponent } from '@/utils/types/types';

import { FieldContext, FieldControlContext } from '../contexts/Field.context';
import { useFieldParts } from '../hooks/useFieldParts';
import type { FieldGroupProps } from '../types/Field.types';

// Consumers' bundlers replace `process.env.NODE_ENV`, so production builds drop the warnings.
// biome-ignore lint/style/useNamingConvention: the name of the environment variable.
declare const process: { env: { NODE_ENV?: string } };

/**
 * Several controls that answer one question: a `<fieldset>` with the `jarl-field-group` class. Its
 * `FieldDescription` and its `FieldError` are about the whole group. Each control has its own label, or its
 * own `Field`.
 *
 * @example
 * <FieldGroup>
 *   <FieldLegend>Topics</FieldLegend>
 *   <Checkbox name="topics" value="releases">Releases</Checkbox>
 *   <Checkbox name="topics" value="events">Events</Checkbox>
 *   <FieldError>{error}</FieldError>
 * </FieldGroup>
 *
 * @see https://naimikan.github.io/jarl/docs/components/field
 */
export const FieldGroup: JarlComponent<FieldGroupProps> = ({
  'aria-describedby': describedBy,
  className,
  ...props
}) => {
  const group = useFieldParts('FieldGroup');
  // Not the one of an option in a RadioGroup, or in a dialog, which are apart from the Field around them.
  const isInField = useContext(FieldControlContext) !== null;

  useEffect(() => {
    if (process.env.NODE_ENV === 'production' || !isInField) {
      return;
    }

    // Once also in strict mode, which runs the effect twice.
    const timer = setTimeout(() =>
      console.warn(
        'Jarl: a FieldGroup is not the control of a Field, and its label does not name it. Take it out of the Field, and name it with a FieldLegend.',
      ),
    );

    return () => clearTimeout(timer);
  }, [isInField]);

  return (
    <FieldContext value={group}>
      {/* In a Field by mistake, every control of the group would connect to it. */}
      <FieldControlContext value={null}>
        <fieldset
          aria-describedby={[describedBy, group.describedBy].filter(Boolean).join(' ') || undefined}
          className={withClassName('jarl-field-group', className)}
          {...props}
        />
      </FieldControlContext>
    </FieldContext>
  );
};

FieldGroup.displayName = 'Jarl.FieldGroup';
