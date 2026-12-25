'use client';

import { type FormEvent, useState } from 'react';

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from '@jarl-ui/react/dialog';

import { Button } from '@/components/wrappers/Button';

export const FormExample = () => {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');

  const subscribe = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setEmail(String(new FormData(event.currentTarget).get('email')));
    setOpen(false);
  };

  return (
    <>
      <Dialog onOpenChange={setOpen} open={open}>
        <DialogTrigger render={<Button />}>Subscribe</DialogTrigger>
        <DialogContent>
          <DialogTitle>Subscribe to the releases</DialogTitle>
          <form onSubmit={subscribe}>
            <label className="dialog-example__field">
              Email
              <input name="email" required type="email" />
            </label>
            <div className="jarl-dialog-footer">
              <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
              <Button type="submit" variant="solid">
                Subscribe
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      <output aria-live="polite">{email ? `Subscribed: ${email}` : null}</output>
    </>
  );
};
