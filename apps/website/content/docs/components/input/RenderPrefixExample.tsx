'use client';

import { Input } from '@jarl/react/input';

export const RenderPrefixExample = () => {
  return <Input aria-label="Price" name="price" renderPrefix={() => <span>Prefix</span>} />;
};
