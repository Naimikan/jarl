'use client';

import { useSyncExternalStore } from 'react';

import { DEFAULT_STEP, type PaletteName } from '@/lib/colors';

/**
 * The color selected on the Theme page, shared by the explorer and the "All colors" overview, which
 * are separate MDX blocks. `focus` asks the explorer to move focus to the selected shade.
 */
export interface ColorSelection {
  focus: boolean;
  palette: PaletteName;
  step: string;
}

const INITIAL: ColorSelection = { palette: 'blue', step: DEFAULT_STEP, focus: false };

let selection = INITIAL;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);

  return () => listeners.delete(listener);
};

export const setColorSelection = (next: Partial<ColorSelection>) => {
  selection = { ...selection, focus: false, ...next };
  for (const listener of listeners) {
    listener();
  }
};

export const useColorSelection = () =>
  useSyncExternalStore(
    subscribe,
    () => selection,
    () => INITIAL,
  );
