import type { ComponentPropsWithRef, ReactNode } from 'react';

export interface RenderFixPropParams {
  disabled?: boolean;
  invalid?: boolean;
  readOnly?: boolean;
}

export type RenderFixProp = (params: RenderFixPropParams) => ReactNode;

export interface OnChangeNumberParams {
  name: InputNumberProps['name'];
  value: InputNumberProps['value'];
}

export interface RenderFixNumberPropParam extends RenderFixPropParams {
  decrease?: (forceMin?: boolean) => void;
  increase?: (forceMax?: boolean) => void;
  inputId?: string;
  max?: number;
  min?: number;
}

export type RenderFixNumberProp = (params: RenderFixNumberPropParam) => ReactNode;

export type InputNumberProps = Omit<
  ComponentPropsWithRef<'input'>,
  | 'type'
  | 'role'
  | 'inputMode'
  | 'defaultChecked'
  | 'checked'
  | 'defaultValue'
  | 'value'
  | 'min'
  | 'max'
  | 'step'
  | 'onChange'
  | 'renderPrefix'
  | 'renderSuffix'
> & {
  /** Classes for the `InputGroup` around the field, appended after `jarl-input-group`. */
  containerClassName?: string;
  /** Classes for the `<input>`, appended after `jarl-input`. */
  inputClassName?: string;
  /** Marks the value as invalid: sets `aria-invalid="true"` and `data-invalid`. */
  invalid?: boolean;
  /** Keeps the field focusable while `disabled`. See `Input`. */
  focusable?: boolean;
  inputMode?: 'numeric' | 'decimal';
  defaultValue?: number;
  value?: number;
  step?: number;
  min?: number;
  max?: number;
  hideStepper?: boolean;
  enableWheelChange?: boolean;
  displayFormatter?: Intl.NumberFormat;
  renderPrefix?: RenderFixNumberProp;
  renderSuffix?: RenderFixNumberProp;
  onChange?: (params: OnChangeNumberParams) => void;
};
