'use client';

import { useState } from 'react';

import { useButton } from '@jarl/react/button';
import { buttonTheme } from '@jarl/theme';

export const HookExample = () => {
  const [count, setCount] = useState(0);
  const buttonProps = useButton({
    nativeButton: false,
    onClick: () => setCount((value) => value + 1),
  });

  return (
    <div className="jarl-button" {...buttonTheme({ variant: 'outline' })} {...buttonProps}>
      Clicked {count} {count === 1 ? 'time' : 'times'}
    </div>
  );
};
