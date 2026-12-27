'use client';

import { useId, useState } from 'react';

import { useCheckbox } from '@jarl-ui/react/checkbox';

interface ExportOptionProps {
  description: string;
  title: string;
}

const ExportOption = ({ description, title }: ExportOptionProps) => {
  const [selected, setSelected] = useState(false);
  const titleId = useId();
  const descriptionId = useId();
  const checkboxProps = useCheckbox({
    'aria-describedby': descriptionId,
    'aria-labelledby': titleId,
    checked: selected,
    nativeInput: false,
    onCheckedChange: setSelected,
  });

  return (
    <div className="export-option" {...checkboxProps}>
      <span aria-hidden="true" className="jarl-checkbox" data-state={checkboxProps['data-state']} />
      <span>
        <strong id={titleId}>{title}</strong>
        <span id={descriptionId}>{description}</span>
      </span>
    </div>
  );
};

export const HookExample = () => (
  <div className="export-options">
    <ExportOption description="One PDF for each." title="Invoices" />
    <ExportOption description="A CSV file." title="Contacts" />
  </div>
);
