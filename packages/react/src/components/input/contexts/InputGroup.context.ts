import { type Context, createContext, type RefObject } from 'react';

/**
 * What a field of the group offers to the parts beside it, such as the stepper buttons of an
 * `InputNumber`. `kind` tells the parts which field registered it.
 */
export interface InputGroupFieldControl {
  kind: string;
}

/** A tiny store, so the parts re-render when the field's control changes and the group does not. */
export interface InputGroupControlStore {
  get: () => InputGroupFieldControl | null;
  set: (control: InputGroupFieldControl | null) => void;
  subscribe: (listener: () => void) => () => void;
}

export interface InputGroupContextValue {
  /** The control of the field of the group, for the parts beside it. */
  control: InputGroupControlStore;
  /** The field of the group, set by the control inside it. */
  fieldRef: RefObject<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null>;
}

export const InputGroupContext: Context<InputGroupContextValue | null> =
  createContext<InputGroupContextValue | null>(null);

export const createControlStore = (): InputGroupControlStore => {
  let control: InputGroupFieldControl | null = null;
  const listeners = new Set<() => void>();

  return {
    get: () => control,
    set: (next) => {
      if (next === control) {
        return;
      }

      control = next;
      listeners.forEach((listener) => {
        listener();
      });
    },
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
  };
};
