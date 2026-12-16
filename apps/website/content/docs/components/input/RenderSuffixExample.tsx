'use client';

import { Input } from '@jarl/react/input';

export const RenderSuffixExample = () => {
  return <Input name="my-input" renderSuffix={() => <span>Suffix</span>} />;
};
