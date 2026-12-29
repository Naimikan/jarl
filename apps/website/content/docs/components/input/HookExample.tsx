'use client';

import { type UseInputProps, useInput } from '@jarl-ui/react/input';

const TitleField = (props: UseInputProps & { id: string }) => {
  const inputProps = useInput<HTMLInputElement, typeof props>(props);

  return <input className="title-field" {...inputProps} />;
};

export const HookExample = () => (
  <div>
    <label htmlFor="hook-title">Title</label>
    <TitleField id="hook-title" />
  </div>
);
