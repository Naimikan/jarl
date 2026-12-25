'use client';

import { useId, useState } from 'react';

import { useCheckbox } from '@jarl-ui/react/checkbox';

interface SettingCardProps {
  description: string;
  title: string;
}

const SettingCard = ({ description, title }: SettingCardProps) => {
  const [enabled, setEnabled] = useState(false);
  const titleId = useId();
  const descriptionId = useId();
  const checkboxProps = useCheckbox({
    'aria-describedby': descriptionId,
    'aria-labelledby': titleId,
    checked: enabled,
    nativeInput: false,
    onCheckedChange: setEnabled,
  });

  return (
    <div className="setting-card" {...checkboxProps}>
      <span aria-hidden="true" className="jarl-checkbox" data-state={checkboxProps['data-state']} />
      <span>
        <strong id={titleId}>{title}</strong>
        <span id={descriptionId}>{description}</span>
      </span>
    </div>
  );
};

export const HookExample = () => (
  <div className="settings">
    <SettingCard description="When someone mentions you." title="Email alerts" />
    <SettingCard description="A summary every Monday." title="Weekly digest" />
  </div>
);
