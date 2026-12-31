'use client';

import type { ReactNode } from 'react';

import { withClassName } from '@/utils/css/withClassName';

import { useNativeSelect } from '../hooks/useNativeSelect';
import type { NativeSelectProps } from '../types/NativeSelect.types';

/**
 * A headless, accessible native `<select>`, with native `<option>` and `<optgroup>` inside. Every prop goes
 * to the `<select>`, so a `<label htmlFor>`, `ref`, `name` and the browser's validation work as usual.
 *
 * @example
 * <label htmlFor="country">Country</label>
 * <NativeSelect id="country" name="country" required>
 *   <option value="">Choose a country</option>
 *   <option value="es">Spain</option>
 *   <option value="fr">France</option>
 * </NativeSelect>
 *
 * @example
 * // Controlled
 * <NativeSelect aria-label="Sort by" value={sort} onValueChange={setSort}>…</NativeSelect>
 *
 * @see https://naimikan.github.io/jarl/docs/components/native-select
 */
export const NativeSelect: {
  <V extends string = string, M extends boolean = false>(props: NativeSelectProps<V, M>): ReactNode;
  displayName: string;
} = <V extends string = string, M extends boolean = false>({
  className,
  ...props
}: NativeSelectProps<V, M>): ReactNode => (
  <select
    className={withClassName('jarl-input jarl-native-select', className)}
    {...useNativeSelect(props as NativeSelectProps<V, M>)}
  />
);

NativeSelect.displayName = 'Jarl.NativeSelect';
