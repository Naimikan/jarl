import type { ReactElement, ReactNode } from 'react';

/** Wraps a control in its `<label>`, next to its `children`. Without any, there is no label. */
export const withLabel = (
  control: ReactElement,
  children: ReactNode,
  className: string,
): ReactElement =>
  children === undefined || children === null || children === false || children === '' ? (
    control
  ) : (
    // biome-ignore lint/a11y/noLabelWithoutControl: the control is inside.
    <label className={className}>
      {control}
      {/* One element: in a flex label, a text with links would be laid out as columns. */}
      <span>{children}</span>
    </label>
  );
