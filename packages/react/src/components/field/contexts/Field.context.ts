import { type Context, createContext } from 'react';

export type FieldPart = 'control' | 'description' | 'error' | 'label';

export interface FieldContextValue {
  controlId: string;
  /** The ids of the help and the error, when there are any. */
  describedBy: string | undefined;
  /** The id of each part that has none of its own. */
  ids: Record<FieldPart, string>;
  /** Whether a control is connected. */
  isConnected: boolean;
  /** `false` until the parts mount, as on the server: nobody knows yet which ones there are. */
  isReady: boolean;
  labelId: string | undefined;
  /** Whose parts they are. */
  name: 'Field' | 'FieldGroup';
  register: (part: FieldPart, id: string) => () => void;
}

/** The `Field` or the `FieldGroup` that a label, a description or an error belongs to. */
export const FieldContext: Context<FieldContextValue | null> =
  createContext<FieldContextValue | null>(null);

/**
 * The `Field` that a control connects to. Apart from the other one, because an `InputGroupAddon` can hold
 * the label but not the control.
 */
export const FieldControlContext: Context<FieldContextValue | null> =
  createContext<FieldContextValue | null>(null);
