'use client';

import { type UseInputProps, useInput } from '@jarl-ui/react/input';

type CommentProps = UseInputProps<HTMLTextAreaElement> & {
  id: string;
  rows?: number;
};

const Comment = ({ rows = 3, ...props }: CommentProps) => {
  const inputProps = useInput<HTMLTextAreaElement, typeof props>(props);

  return <textarea className="jarl-input" rows={rows} {...inputProps} />;
};

export const HookExample = () => (
  <div>
    <label htmlFor="hook-comment">Comment</label>
    <Comment id="hook-comment" />
  </div>
);
