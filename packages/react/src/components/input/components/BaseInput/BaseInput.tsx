'use client';

import { type ChangeEvent, useCallback, useId } from 'react';

import type { JarlComponent } from '@/utils/types/types';

import { useAriaAttributes } from '../../../../hooks/useAriaAttributes';
import { useDataAttributes } from '../../../../hooks/useDataAttributes';
import { useFocusable } from '../../../../hooks/useFocusable';
import { withClassName } from '../../../../utils/css/withClassName';
import type { BaseInputProps } from '../../types/BaseInput.types';

import './BaseInput.styles.css';

export const BaseInput: JarlComponent<BaseInputProps> = ({
  inputClassName,
  containerClassName,
  invalid,
  ref,
  id,
  focusable,
  disabled,
  value,
  readOnly,
  renderPrefix,
  renderSuffix,
  onChange,
  ...inputProps
}) => {
  const defaultId = useId();
  const idToUse = id || defaultId;

  const containerId = idToUse;
  const inputId = `${idToUse}:input`;

  const ariaAttributes = useAriaAttributes(inputProps, ['aria-disabled', 'aria-invalid']);
  const dataAttributes = useDataAttributes(inputProps);

  const inputFieldFocusableProps = useFocusable('input', {
    disabled,
    focusable,
  });

  const inputContainerFocusableProps = {
    'aria-disabled':
      inputFieldFocusableProps['aria-disabled'] || inputFieldFocusableProps.disabled || undefined,
    tabIndex: inputFieldFocusableProps['aria-disabled'] ? 0 : undefined,
  };

  const changeHandler = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      if (!disabled) {
        onChange?.(event);
      }
    },
    [disabled, onChange],
  );

  return (
    <div
      className={withClassName('jarl-input', containerClassName)}
      id={containerId}
      {...inputContainerFocusableProps}
    >
      {renderPrefix?.({
        disabled,
        invalid,
        readOnly,
      })}
      <input
        className={withClassName('jarl-input__field', inputClassName)}
        ref={ref}
        {...ariaAttributes}
        {...dataAttributes}
        {...inputFieldFocusableProps}
        {...inputProps}
        aria-invalid={invalid ? true : undefined}
        id={inputId}
        onChange={changeHandler}
        readOnly={readOnly ? true : undefined}
        value={value}
      />
      {renderSuffix?.({
        disabled,
        invalid,
        readOnly,
      })}
    </div>
  );
};

BaseInput.displayName = 'Jarl.BaseInput';
