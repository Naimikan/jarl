'use client';

import type { ReactNode } from 'react';

import { useButton } from '@/components/button/hooks/useButton';
import { getButtonDefaults } from '@/hooks/getButtonDefaults';
import { getRenderedProp, useRender } from '@/hooks/useRender';
import { withClassName } from '@/utils/css/withClassName';
import { composeEventHandlers } from '@/utils/react/composeEventHandlers';

import { useInputNumberStepper } from '../hooks/useInputNumberStepper';
import type {
  InputNumberStepperProps,
  InputNumberStepperRenderProps,
} from '../types/InputNumber.types';

const Chevron = ({ up }: { up: boolean }) => (
  <svg
    aria-hidden="true"
    fill="none"
    height="1em"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="2"
    viewBox="0 0 24 24"
    width="1em"
  >
    <path d={up ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} />
  </svg>
);

interface InputNumberStepperOwnProps extends InputNumberStepperProps {
  direction: 'increment' | 'decrement';
  part: string;
}

/** The shared part behind `InputNumberIncrement` and `InputNumberDecrement`. */
export const InputNumberStepper = ({
  'aria-label': ariaLabel,
  children,
  className,
  direction,
  disabled = false,
  nativeButton,
  onMouseDown,
  onPointerDown,
  onPointerLeave,
  part,
  ref,
  render,
  tabIndex,
  ...props
}: InputNumberStepperOwnProps): ReactNode => {
  const stepper = useInputNumberStepper(direction, part, disabled);
  const increment = direction === 'increment';
  const hasContent = Boolean(children ?? getRenderedProp(render, 'children'));

  const buttonProps = useButton({
    ...props,
    disabled: disabled || !stepper.enabled,
    nativeButton,
    onClick: composeEventHandlers(props.onClick, stepper.handleClick),
  });

  const { asked, defaults } = getButtonDefaults(props, buttonProps);

  return useRender<InputNumberStepperRenderProps>(
    render,
    {
      ...buttonProps,
      'aria-controls': stepper.inputId,
      'aria-label': ariaLabel,
      children: hasContent ? (children ?? undefined) : <Chevron up={increment} />,
      className: withClassName(`jarl-input-number-${direction}`, className),
      // `false` would undo the `disabled` of the element in `render`.
      disabled: buttonProps.disabled || undefined,
      onMouseDown: stepper.enabled
        ? composeEventHandlers(onMouseDown, stepper.handleMouseDown)
        : undefined,
      // A disabled part runs no handler (CONVENTIONS rule 2), but a press at the limit still leaves the
      // focus in the field. In the capture phase: a disabled `Button` in `render` drops `onMouseDown`.
      onMouseDownCapture: stepper.enabled ? props.onMouseDownCapture : stepper.handleMouseDown,
      onPointerDown: stepper.enabled
        ? composeEventHandlers(onPointerDown, stepper.handlePointerDown)
        : undefined,
      onPointerLeave: composeEventHandlers(onPointerLeave, stepper.handlePointerLeave),
      ref,
      ...asked,
      tabIndex,
    } as InputNumberStepperRenderProps,
    (rendered) => <button {...rendered} type={buttonProps.type} />,
    {
      ...defaults,
      // With content, the visible text names the button (WCAG 2.5.3 Label in Name).
      'aria-label': hasContent ? undefined : increment ? 'Increase' : 'Decrease',
      tabIndex: -1,
    } as InputNumberStepperRenderProps,
  );
};
