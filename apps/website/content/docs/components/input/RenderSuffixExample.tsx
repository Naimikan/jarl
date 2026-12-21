'use client';

import { Input } from '@jarl/react/input';

export const RenderSuffixExample = () => {
  return <Input aria-label="Weight" name="weight" renderSuffix={() => <span>Suffix</span>} />;
};
