'use client';

import { useId } from 'react';

import { useSwitch } from '@jarl-ui/react/switch';

interface ChannelProps {
  description: string;
  title: string;
}

const Channel = ({ description, title }: ChannelProps) => {
  const titleId = useId();
  const descriptionId = useId();
  const switchProps = useSwitch({
    'aria-describedby': descriptionId,
    'aria-labelledby': titleId,
    nativeInput: false,
  });

  return (
    <div className="channel jarl-switch-row" {...switchProps}>
      <span>
        <strong id={titleId}>{title}</strong>
        <span id={descriptionId}>{description}</span>
      </span>
      <span aria-hidden="true" className="jarl-switch" data-state={switchProps['data-state']} />
    </div>
  );
};

export const HookExample = () => (
  <div className="channels">
    <Channel description="When someone mentions you." title="Email" />
    <Channel description="Only from your team." title="Push" />
  </div>
);
