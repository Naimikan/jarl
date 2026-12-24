'use client';

import { useState } from 'react';

import { Button } from '@/components/wrappers/Button';

export const ToggleExample = () => {
  const [bold, setBold] = useState(false);

  return (
    <Button
      aria-pressed={bold}
      className="toggle"
      color="blue"
      onClick={() => setBold((value) => !value)}
      variant={bold ? 'solid' : 'outline'}
    >
      Bold
    </Button>
  );
};
