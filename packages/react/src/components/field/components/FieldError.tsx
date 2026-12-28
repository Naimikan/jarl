'use client';

import { useEffect, useState } from 'react';

import { getRenderedProp, useRender } from '@/hooks/useRender';
import { withClassName } from '@/utils/css/withClassName';
import type { JarlComponent } from '@/utils/types/types';

import { useFieldPart } from '../hooks/useFieldPart';
import type { FieldErrorProps, FieldPartRenderProps } from '../types/Field.types';

// Consumers' bundlers replace `process.env.NODE_ENV`, so production builds drop the warnings.
// biome-ignore lint/style/useNamingConvention: the name of the environment variable.
declare const process: { env: { NODE_ENV?: string } };

/**
 * The error of the control of a `Field`, or of a whole `FieldGroup`: a `<div aria-live="polite">` with the
 * `jarl-field-error` class, or the element in `render`. Always render it, empty while there is no error: a
 * screen reader only announces the text that enters an element that was already there.
 *
 * @example
 * <FieldError>{error}</FieldError>
 */
export const FieldError: JarlComponent<FieldErrorProps> = ({
  className,
  id: ownId,
  render,
  ...props
}) => {
  const { field, id } = useFieldPart('FieldError', 'error', ownId);
  const isAlert = (props.role ?? getRenderedProp(render, 'role')) === 'alert';
  const isPolite =
    !isAlert && (props['aria-live'] ?? getRenderedProp(render, 'aria-live')) !== 'off';
  // Mounted after its Field, and not with it.
  const [late] = useState(field.isReady);

  useEffect(() => {
    if (process.env.NODE_ENV === 'production' || !(late && isPolite)) {
      return;
    }

    const timer = setTimeout(() => {
      if (document.getElementById(id)?.textContent?.trim()) {
        console.warn(
          'Jarl: a FieldError appeared with its text, so a screen reader may not announce it. Render it always, empty while there is no error: <FieldError>{error}</FieldError>.',
        );
      }
    });

    return () => clearTimeout(timer);
  }, [late, isPolite, id]);

  return useRender<FieldPartRenderProps>(
    render,
    {
      ...props,
      className: withClassName('jarl-field-error', className),
      id,
    } as FieldPartRenderProps,
    (rendered) => <div {...rendered} />,
    // An alert is announced by itself, whole and at once. In the rest, the whole text and not only what changes.
    isAlert ? {} : { 'aria-atomic': true, 'aria-live': 'polite' },
  );
};

FieldError.displayName = 'Jarl.FieldError';
