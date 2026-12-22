'use client';

import { IconSearch } from '@tabler/icons-react';

import { Input } from '@jarl/react/input';

export const RenderPrefixExample = () => {
  return (
    <Input
      aria-label="Search"
      name="search"
      renderPrefix={() => <IconSearch aria-hidden size={16} />}
      type="search"
    />
  );
};
