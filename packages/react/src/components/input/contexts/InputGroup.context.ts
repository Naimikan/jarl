import { type Context, createContext, type RefObject } from 'react';

export interface InputGroupContextValue {
  /** The field of the group, set by the `Input` (or `useInput`) inside it. */
  fieldRef: RefObject<HTMLInputElement | HTMLTextAreaElement | null>;
}

export const InputGroupContext: Context<InputGroupContextValue | null> =
  createContext<InputGroupContextValue | null>(null);
