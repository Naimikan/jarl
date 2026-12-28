'use client';

import { RadioGroup, type UseRadioProps, useRadio } from '@jarl-ui/react/radio';

interface SizeProps extends UseRadioProps {
  children: string;
}

const Size = ({ children, ...props }: SizeProps) => (
  <label className="size">
    <input {...useRadio(props)} />
    {children}
  </label>
);

export const HookExample = () => (
  <RadioGroup aria-label="Size" className="sizes" defaultValue="m" name="size">
    <Size value="s">S</Size>
    <Size value="m">M</Size>
    <Size value="l">L</Size>
  </RadioGroup>
);
