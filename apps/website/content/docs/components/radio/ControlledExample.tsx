'use client';

import { useState } from 'react';

import { Radio, RadioGroup } from '@jarl-ui/react/radio';

const PRICES = { monthly: '€12 each month', yearly: '€120 each year' };

export const ControlledExample = () => {
  const [period, setPeriod] = useState<keyof typeof PRICES>('monthly');

  return (
    <div>
      <RadioGroup aria-label="Billing period" onValueChange={setPeriod} value={period}>
        <Radio value="monthly">Monthly</Radio>
        <Radio value="yearly">Yearly</Radio>
      </RadioGroup>
      <p role="status">{PRICES[period]}</p>
    </div>
  );
};
