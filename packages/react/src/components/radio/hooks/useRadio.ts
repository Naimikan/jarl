'use client';

import {
  type FocusEvent,
  type MouseEvent,
  type SyntheticEvent,
  useContext,
  useState,
  useSyncExternalStore,
} from 'react';

import { useCheckbox } from '@/components/checkbox/hooks/useCheckbox';
import { useFieldControl } from '@/components/field/hooks/useField';
import { getActiveElement } from '@/utils/dom/getActiveElement';
import { joinTokens } from '@/utils/dom/joinTokens';
import { NO_ACTIVATION } from '@/utils/react/noActivation';

import { RadioGroupContext } from '../contexts/RadioGroup.context';
import type { UseRadioProps, UseRadioReturn } from '../types/Radio.types';

const subscribeToNothing = () => () => {};

/**
 * The behavior of `Radio` with no markup and no styles. Spread the result on your `<input>`. It is only for
 * a native input: the browser moves the focus and the choice of a group with the arrow keys.
 *
 * Inside a `RadioGroup`, it takes its name, its value and its state.
 *
 * @example
 * const Star = (props) => <input className="star" {...useRadio(props)} />;
 *
 * <RadioGroup aria-label="Rating" name="rating">
 *   <Star aria-label="1 star" value="1" />
 *   <Star aria-label="2 stars" value="2" />
 * </RadioGroup>
 *
 * @see https://naimikan.github.io/jarl/docs/components/radio
 */
export const useRadio = <P extends UseRadioProps>(props: P & UseRadioProps): UseRadioReturn<P> => {
  const group = useContext(RadioGroupContext);
  const connected = useFieldControl<UseRadioProps>(props, true);
  const { checked, defaultChecked, invalid, name, onBlur, onCheckedChange, required, value } =
    connected;
  const [hasKeyboardFocus, setHasKeyboardFocus] = useState(false);

  // The group knows its help and its error when they mount, and a radio in a `<Suspense>` hydrates later.
  const hydrated = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );

  const radioProps = useCheckbox<HTMLInputElement, UseRadioProps & { 'aria-describedby'?: string }>(
    {
      ...connected,
      'aria-describedby': joinTokens(
        connected['aria-describedby'],
        hydrated ? group?.describedBy : undefined,
      ),
      checked: group && group.value !== undefined ? group.value === value : checked,
      defaultChecked:
        group?.defaultValue === undefined ? defaultChecked : group.defaultValue === value,
      indeterminate: false,
      invalid: invalid ?? group?.invalid,
      name: name ?? group?.name,
      nativeInput: true,
      onCheckedChange: (next: boolean, event: SyntheticEvent<HTMLInputElement>) => {
        onCheckedChange?.(next, event);
        group?.onValueChange?.(value, event);
      },
      required: required ?? group?.required,
    },
  );

  return {
    ...radioProps,
    // The browser disables the radios of the group, but still sends them the pointer events.
    ...(group?.disabled && NO_ACTIVATION),
    // ARIA has no invalid state for a radio: the group has it.
    'aria-invalid': (props as { 'aria-invalid'?: true })['aria-invalid'],
    // Safari does not match `:focus-visible` on the radio that the arrow keys reach.
    'data-focus-visible': hasKeyboardFocus || undefined,
    onBlur: (event: FocusEvent<HTMLInputElement>) => {
      onBlur?.(event);
      // It is still the active element when what lost the focus is the window.
      if (getActiveElement(event.currentTarget.ownerDocument) !== event.currentTarget) {
        setHasKeyboardFocus(false);
      }
    },
    onClick: (event: MouseEvent<HTMLInputElement>) => {
      const radio = event.currentTarget;

      // The browser clicks the radio that the arrow keys reach, with no `detail`.
      setHasKeyboardFocus(
        event.detail === 0 &&
          getActiveElement(radio.ownerDocument) === radio &&
          !radio.matches(':focus-visible'),
      );
      radioProps.onClick(event);

      if (event.defaultPrevented) {
        group?.onCancel();
      }
    },
    type: 'radio',
  } as unknown as UseRadioReturn<P>;
};
