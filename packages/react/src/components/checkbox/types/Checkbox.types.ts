import type { AriaAttributes, ChangeEvent, ComponentType, ReactNode } from 'react';

import type { DataAttributes } from '../../../utils/types/types';
import type { Positions } from '../constants';

export type CheckboxPositions = (typeof Positions)[keyof typeof Positions];

interface OnChangeParams {
  event: ChangeEvent;
  name: CheckboxProps['name'];
  value: CheckboxProps['checked'];
}

export type CheckboxCustomComponentProps = Omit<
  CheckboxProps,
  'as' | 'checked' | 'defaultChecked' | 'focusable'
> & {
  checked: boolean | undefined;
  checkboxId: string;
  inputId: string;
  labelId: string;
  checkmarkId: string;
};

export interface CheckboxProps extends AriaAttributes, DataAttributes {
  as?: ComponentType<CheckboxCustomComponentProps>;
  checked?: boolean;
  children: ReactNode;
  className?: string;
  defaultChecked?: boolean;
  disabled?: boolean;
  focusable?: boolean;
  indeterminate?: boolean;
  invalid?: boolean;
  name?: string;
  onChange?: (params: OnChangeParams) => void;
  position?: CheckboxPositions;
}
