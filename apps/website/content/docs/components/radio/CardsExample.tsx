'use client';

import { useId } from 'react';

import { Field, FieldLabel } from '@jarl-ui/react/field';
import { Radio, RadioGroup } from '@jarl-ui/react/radio';

interface PlanProps {
  description: string;
  title: string;
  value: string;
}

const Plan = ({ description, title, value }: PlanProps) => {
  const titleId = useId();
  const descriptionId = useId();

  return (
    <label className="plan-card">
      <Radio aria-describedby={descriptionId} aria-labelledby={titleId} value={value} />
      <span>
        <strong id={titleId}>{title}</strong>
        <span id={descriptionId}>{description}</span>
      </span>
    </label>
  );
};

export const CardsExample = () => (
  <Field>
    <FieldLabel>Plan</FieldLabel>
    <RadioGroup className="plan-cards" defaultValue="free" name="plan">
      <Plan description="Three projects." title="Free" value="free" />
      <Plan description="Projects without limit." title="Pro" value="pro" />
    </RadioGroup>
  </Field>
);
