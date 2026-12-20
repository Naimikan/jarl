'use client';

import { type ChangeEvent, useCallback } from 'react';

import type { JarlComponent } from '@/utils/types/types';

import { useControlledField } from '../../../../hooks/useControlledField';
import { isDefinedAndNotNull } from '../../../../utils/assert/isDefinedAndNotNull';
import { BaseInput } from '../BaseInput/BaseInput';
import type { InputProps } from '../../types/Input.types';

export const Input: JarlComponent<InputProps> = ({
  value,
  defaultValue,
  onChange,
  name,
  ...otherProps
}) => {
  const { isControlledField, fieldValue, setFieldValue } = useControlledField<
    typeof value | undefined
  >({
    value,
    defaultValue,
    initialitator: () => {
      if (isDefinedAndNotNull(defaultValue)) {
        return defaultValue;
      }

      if (isDefinedAndNotNull(value)) {
        return value;
      }

      return undefined;
    },
  });

  const handleChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const { value } = event.target;

      if (!isControlledField) {
        setFieldValue(value);
      }

      onChange?.({ value, name });
    },
    [isControlledField, setFieldValue, name, onChange],
  );

  return <BaseInput name={name} onChange={handleChange} value={fieldValue ?? ''} {...otherProps} />;
};

Input.displayName = 'Jarl.Input';
