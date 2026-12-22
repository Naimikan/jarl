import { IconExclamationMark, IconInfoSmall } from '@tabler/icons-react';
import type { ComponentPropsWithoutRef } from 'react';

const KINDS = {
  note: { Icon: IconInfoSmall, label: 'Note:' },
  warning: { Icon: IconExclamationMark, label: 'Warning:' },
};

export type CalloutProps = ComponentPropsWithoutRef<'div'> & { 'data-kind'?: string };

/** `> [!NOTE]` and `> [!WARNING]`, from `bin/remark-callouts.mjs`. Styled in `Prose.css`. */
export const Callout = ({ children, ...props }: CalloutProps) => {
  const { Icon, label } = KINDS[props['data-kind'] === 'warning' ? 'warning' : 'note'];

  return (
    <div {...props}>
      <span aria-hidden className="callout__badge">
        <Icon size={16} stroke={2.5} />
      </span>
      <span className="visually-hidden">{label}</span>
      {children}
    </div>
  );
};
