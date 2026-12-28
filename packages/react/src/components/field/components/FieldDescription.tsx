'use client';

import { useRender } from '@/hooks/useRender';
import { withClassName } from '@/utils/css/withClassName';
import type { JarlComponent } from '@/utils/types/types';

import { useFieldPart } from '../hooks/useFieldPart';
import type { FieldDescriptionProps, FieldPartRenderProps } from '../types/Field.types';

/**
 * Help for the control of a `Field`, or for a whole `FieldGroup`: a `<p>` with the
 * `jarl-field-description` class, or the element in `render`. The control, or the group, points to it with
 * `aria-describedby`.
 *
 * @example
 * <FieldDescription>At least 8 characters.</FieldDescription>
 */
export const FieldDescription: JarlComponent<FieldDescriptionProps> = ({
  className,
  id: ownId,
  render,
  ...props
}) => {
  const { id } = useFieldPart('FieldDescription', 'description', ownId);

  return useRender<FieldPartRenderProps>(
    render,
    {
      ...props,
      className: withClassName('jarl-field-description', className),
      id,
    } as FieldPartRenderProps,
    (rendered) => <p {...rendered} />,
  );
};

FieldDescription.displayName = 'Jarl.FieldDescription';
