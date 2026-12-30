import { Button } from '@jarl-ui/react/button';
import { buttonTheme } from '@jarl-ui/theme';

import './StyleSwitch.css';

export interface StyleSwitchProps<Value extends string> {
  className?: string;
  /** What it changes, for screen readers. */
  label: string;
  onChange: (value: Value) => void;
  options: readonly { label: string; value: Value }[];
  value: Value;
}

/** Changes the stylesheet of a live example. */
export const StyleSwitch = <Value extends string>({
  className = '',
  label,
  onChange,
  options,
  value,
}: StyleSwitchProps<Value>) => (
  <fieldset className={`style-switch ${className}`.trim()}>
    <legend className="visually-hidden">{label}</legend>
    {options.map((option) => (
      <Button
        aria-pressed={option.value === value}
        className="style-switch__option"
        key={option.value}
        onClick={() => onChange(option.value)}
        {...buttonTheme({ variant: 'ghost' })}
      >
        <span className="style-switch__label" data-text={option.label}>
          {option.label}
        </span>
      </Button>
    ))}
  </fieldset>
);
