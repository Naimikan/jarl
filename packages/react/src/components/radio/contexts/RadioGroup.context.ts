import { type Context, createContext, type SyntheticEvent } from 'react';

export interface RadioGroupContextValue {
  defaultValue: string | undefined;
  /** The ids of the help and the error, which VoiceOver only reads on each radio. */
  describedBy: string | undefined;
  disabled: boolean;
  invalid: boolean;
  name: string;
  /** After a click that was cancelled, on any radio of the group. */
  onCancel: () => void;
  onValueChange: ((value: string, event: SyntheticEvent<HTMLInputElement>) => void) | undefined;
  required: boolean;
  /** `null` when none is chosen, and `undefined` when the browser keeps the value. */
  value: string | null | undefined;
}

/** The `RadioGroup` that a radio belongs to. */
export const RadioGroupContext: Context<RadioGroupContextValue | null> =
  createContext<RadioGroupContextValue | null>(null);
