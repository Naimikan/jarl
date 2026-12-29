'use client';

import { useContext, useLayoutEffect, useSyncExternalStore } from 'react';

import { joinTokens } from '@/utils/dom/joinTokens';

import { FieldControlContext } from '../contexts/Field.context';
import type { UseFieldProps, UseFieldReturn } from '../types/Field.types';

const subscribeToNothing = () => () => {};

/**
 * Connects one of Jarl's controls to the `Field` around it. `labelable` is whether a `<label>` can name
 * the element: any other needs `aria-labelledby`.
 */
export const useFieldControl = <P extends object>(props: P, labelable: boolean): P => {
  const own = props as UseFieldProps;
  const context = useContext(FieldControlContext);
  // Already connected, when the props come from `useField`.
  const field = (props as UseFieldReturn<P>)['data-field-control'] ? null : context;
  const id = own.id ?? field?.ids.control;
  const register = field?.register;

  useLayoutEffect(() => (register && id ? register('control', id) : undefined), [register, id]);

  // A control in a `<Suspense>` hydrates after its Field, which knows by then the parts that there are: the
  // first render has to list the same ids as the server.
  const hydrated = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );

  if (!field) {
    return props;
  }

  const { ids } = field;
  const fieldDescribedBy = hydrated ? field.describedBy : `${ids.description} ${ids.error}`;

  return {
    ...props,
    id,
    'aria-describedby': joinTokens(own['aria-describedby'], fieldDescribedBy),
    // On the server, the label does not know an id of the control's own: the control points to the label.
    ...(!((labelable && (hydrated || !own.id)) || own['aria-label'] || own['aria-labelledby']) && {
      'aria-labelledby': hydrated ? field.labelId : ids.label,
    }),
    'data-field-control': true,
  };
};

/**
 * Connects a control that is not Jarl's to the `Field` around it: its label, its description and its
 * error. Call it in a component rendered inside the `Field`, and spread the result on the element that
 * takes the focus. An `id` or an `aria-describedby` of yours goes in `props`: on the element, the spread
 * replaces it. Jarl's own controls do not need the hook.
 *
 * @example
 * const Country = (props) => <select {...useField(props)} />;
 *
 * <Field>
 *   <FieldLabel>Country</FieldLabel>
 *   <Country name="country">…</Country>
 * </Field>
 *
 * @see https://naimikan.github.io/jarl/docs/components/field
 */
export const useField = <P extends object>(props: P & UseFieldProps): UseFieldReturn<P> =>
  useFieldControl(props, false) as unknown as UseFieldReturn<P>;
