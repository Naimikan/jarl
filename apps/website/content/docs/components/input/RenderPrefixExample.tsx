'use client';

import { Input } from '@jarl/react/input';

export const RenderPrefixExample = () => {
  return <Input name="my-input" renderPrefix={() => <span>Prefix</span>} />;
};
