'use client';

import { type ChangeEvent, useCallback, useId } from 'react';

import { useAriaAttributes } from '../../../hooks/useAriaAttributes';
import { useControlledField } from '../../../hooks/useControlledField';
import { useDataAttributes } from '../../../hooks/useDataAttributes';
import { useFocusable } from '../../../hooks/useFocusable';
import { isDefinedAndNotNull } from '../../../utils/assert/isDefinedAndNotNull';
import { withClassName } from '../../../utils/css/withClassName';
import { Positions } from '../constants';
import { Checkmark } from './Checkmark';

import './Checkbox.styles.css';

import type { CheckboxProps } from '../types/Checkbox.types';

export const Checkbox = ({
  as: CustomComponent,
  className,
  children,
  checked,
  defaultChecked,
  ...props
}: CheckboxProps) => {
  const {
    disabled,
    focusable,
    invalid,
    name,
    position = Positions.right,
    indeterminate = false,
    onChange,
  } = props;

  const ariaAttributes = useAriaAttributes(props, [
    'aria-checked',
    'aria-invalid',
    'aria-labelledby',
    'aria-disabled',
  ]);
  const dataAttributes = useDataAttributes(props, ['data-position']);

  const checkboxId = useId();
  const checkboxInputId = `${checkboxId}:input`;
  const checkboxMarkId = `${checkboxId}:mark`;
  const checkboxLabelId = `${checkboxId}:label`;

  const focusableProps = useFocusable('input', {
    disabled,
    focusable,
  });

  const { isControlledField, fieldValue, setFieldValue } = useControlledField<boolean | undefined>({
    value: checked,
    defaultValue: defaultChecked,
    initialitator: () => {
      if (isDefinedAndNotNull(defaultChecked)) {
        return defaultChecked;
      }

      if (isDefinedAndNotNull(checked)) {
        return checked;
      }

      return false;
    },
  });

  const changeHandler = useCallback(
    (event: ChangeEvent) => {
      if (!disabled) {
        const newCheckedValue = !fieldValue;

        if (!isControlledField) {
          setFieldValue(newCheckedValue);
        }

        onChange?.({ value: newCheckedValue, name, event });
      }
    },
    [disabled, fieldValue, isControlledField, setFieldValue, name, onChange],
  );

  return (
    <label
      className={withClassName('jarl-checkbox', className)}
      data-position={position}
      id={checkboxId}
      {...dataAttributes}
    >
      <input
        aria-checked={indeterminate && fieldValue ? 'mixed' : undefined}
        aria-invalid={invalid || undefined}
        aria-labelledby={checkboxLabelId}
        checked={fieldValue}
        className="jarl-checkbox__input"
        id={checkboxInputId}
        name={name}
        onChange={changeHandler}
        type="checkbox"
        {...focusableProps}
        {...ariaAttributes}
      />
      {isDefinedAndNotNull(CustomComponent) ? (
        <CustomComponent
          checkboxId={checkboxId}
          checked={fieldValue}
          checkmarkId={checkboxMarkId}
          inputId={checkboxInputId}
          labelId={checkboxLabelId}
          {...props}
        >
          {children}
        </CustomComponent>
      ) : (
        <>
          <Checkmark
            checked={fieldValue}
            id={checkboxMarkId}
            indeterminate={indeterminate}
            invalid={invalid}
          />
          <span className="jarl-checkbox__label" id={checkboxLabelId}>
            {children}
          </span>
        </>
      )}
    </label>
  );
};

Checkbox.displayName = 'Jarl.Checkbox';

Checkbox.Positions = Positions;

Checkbox.Checkmark = Checkmark;
