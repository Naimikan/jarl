'use client';

import { type ReactNode, useId, useMemo, useRef } from 'react';

import { FieldControlContext } from '@/components/field/contexts/Field.context';
import { useFieldControl } from '@/components/field/hooks/useField';
import { useGroupNameWarning } from '@/hooks/useGroupNameWarning';
import { useLatest } from '@/hooks/useLatest';
import { withClassName } from '@/utils/css/withClassName';
import { composeRefs } from '@/utils/react/composeRefs';

import { RadioGroupContext } from '../contexts/RadioGroup.context';
import type { RadioGroupProps } from '../types/Radio.types';

/**
 * A choice of one option: a `<fieldset role="radiogroup">` with the `jarl-radio-group` class, which holds the
 * name and the value of the `Radio`s in it. Inside a `Field`, it takes its label, its description and its
 * error. Without one, name it with `aria-label`.
 *
 * @example
 * <Field>
 *   <FieldLabel>Plan</FieldLabel>
 *   <RadioGroup name="plan" defaultValue="free">
 *     <Radio value="free">Free</Radio>
 *     <Radio value="pro">Pro</Radio>
 *   </RadioGroup>
 * </Field>
 *
 * @see https://naimikan.github.io/jarl/docs/components/radio
 */
export const RadioGroup: {
  <V extends string = string>(props: RadioGroupProps<V>): ReactNode;
  displayName: string;
} = <V extends string = string>(props: RadioGroupProps<V>): ReactNode => {
  const {
    children,
    className,
    defaultValue,
    invalid = false,
    name: ownName,
    onValueChange,
    ref,
    required = false,
    value,
    ...rest
  } = useFieldControl(props, false);
  const generatedName = useId();
  const name = ownName ?? generatedName;
  const describedBy = rest['aria-describedby'];
  const disabled = rest.disabled === true;
  const fieldset = useRef<HTMLFieldSetElement>(null);
  const mergedRef = useMemo(() => composeRefs(ref, fieldset), [ref]);
  const latest = useLatest({ onValueChange });

  useGroupNameWarning(fieldset, 'RadioGroup');

  const group = useMemo(
    () => ({
      defaultValue,
      describedBy,
      disabled,
      invalid,
      name,
      onCancel: () => {
        // Once the browser has put the choice back. React took the chosen radio as not chosen meanwhile, and
        // would report it as a change when it is reached again: writing its state tells React.
        setTimeout(() => {
          for (const each of fieldset.current?.elements ?? []) {
            const radio = each as HTMLInputElement;

            if (radio.type === 'radio' && radio.checked) {
              radio.checked = true;
            }
          }
        });
      },
      onValueChange: (next: string, event: Parameters<NonNullable<typeof onValueChange>>[1]) =>
        latest.current.onValueChange?.(next as V, event),
      required,
      value,
    }),
    [defaultValue, describedBy, disabled, invalid, name, required, value],
  );

  return (
    <fieldset
      {...rest}
      aria-invalid={rest['aria-invalid'] ?? (invalid || undefined)}
      aria-required={rest['aria-required'] ?? (required || undefined)}
      className={withClassName('jarl-radio-group', className)}
      data-invalid={invalid || undefined}
      ref={mergedRef}
      // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: ARIA in HTML allows it on a fieldset.
      role="radiogroup"
    >
      {/* The group is the control of the Field: the ones inside it have their own. */}
      <FieldControlContext value={null}>
        <RadioGroupContext value={group}>{children}</RadioGroupContext>
      </FieldControlContext>
    </fieldset>
  );
};

RadioGroup.displayName = 'Jarl.RadioGroup';
