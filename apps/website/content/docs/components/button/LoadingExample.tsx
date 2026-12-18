'use client';

import { useEffect, useId, useState } from 'react';

import { Button } from '@/components/wrappers/Button';

export const LoadingExample = () => {
  const [loading, setLoading] = useState(false);
  const labelId = useId();

  useEffect(() => {
    if (!loading) {
      return;
    }

    const timeout = setTimeout(() => setLoading(false), 3000);

    return () => clearTimeout(timeout);
  }, [loading]);

  return (
    <Button
      aria-labelledby={labelId}
      color="blue"
      disabled={loading}
      focusable
      onClick={() => setLoading(true)}
    >
      <span id={labelId}>{loading ? 'Saving...' : 'Save'}</span>
    </Button>
  );
};
