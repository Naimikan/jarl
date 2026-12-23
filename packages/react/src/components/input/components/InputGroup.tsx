'use client';

import { type MouseEvent, useRef, useState } from 'react';

import { withClassName } from '@/utils/css/withClassName';
import { composeEventHandlers } from '@/utils/react/composeEventHandlers';
import type { JarlComponent } from '@/utils/types/types';

import {
  createControlStore,
  InputGroupContext,
  type InputGroupContextValue,
} from '../contexts/InputGroup.context';
import type { InputGroupProps } from '../types/Input.types';

const INTERACTIVE_CONTENT =
  'a[href], button, input, select, textarea, label, summary, [tabindex], [contenteditable="true"]';

/**
 * The frame around an `Input` and its addons (`InputGroupAddon`): an icon, a unit, a button... It has
 * no role and no state of its own; the theme reads the field's state (`:has(.jarl-input:disabled)`).
 *
 * A press on the group that does not land on interactive content (a unit, an icon, the padding) moves
 * the focus to the field.
 *
 * @example
 * <label htmlFor="price">Price</label>
 * <InputGroup>
 *   <InputGroupAddon>€</InputGroupAddon>
 *   <Input id="price" inputMode="decimal" />
 * </InputGroup>
 *
 * @see https://naimikan.github.io/jarl/docs/components/input
 */
export const InputGroup: JarlComponent<InputGroupProps> = ({
  children,
  className,
  onMouseDown,
  ...props
}) => {
  const fieldRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const [context] = useState<InputGroupContextValue>(() => ({
    control: createControlStore(),
    fieldRef,
  }));

  const handleMouseDown = composeEventHandlers<MouseEvent<HTMLDivElement>>(onMouseDown, (event) => {
    const field = fieldRef.current;

    if (
      event.button !== 0 ||
      !field ||
      field.disabled ||
      !(event.target instanceof Element) ||
      event.target.closest(INTERACTIVE_CONTENT)
    ) {
      return;
    }

    // Without this, the press would move the focus to the body after `focus()`.
    event.preventDefault();
    field.focus();
  });

  return (
    <InputGroupContext value={context}>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: a pointer shortcut; the field itself is in the tab order. */}
      <div
        className={withClassName('jarl-input-group', className)}
        onMouseDown={handleMouseDown}
        {...props}
      >
        {children}
      </div>
    </InputGroupContext>
  );
};

InputGroup.displayName = 'Jarl.InputGroup';
