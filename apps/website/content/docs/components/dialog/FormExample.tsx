'use client';

import { type FormEvent, useState } from 'react';

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from '@jarl-ui/react/dialog';
import { Field, FieldDescription, FieldLabel } from '@jarl-ui/react/field';
import { Input } from '@jarl-ui/react/input';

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
        <DialogTrigger render={<Button>Subscribe</Button>} />
        <DialogContent>
          <DialogTitle>Subscribe to the releases</DialogTitle>
          <form onSubmit={subscribe}>
            <Field>
              <FieldLabel>Email</FieldLabel>
              <Input autoComplete="email" name="email" required type="email" />
              <FieldDescription>Required. You get one email per release.</FieldDescription>
            </Field>
            <div className="jarl-dialog-footer">
              <DialogClose render={<Button variant="ghost">Cancel</Button>} />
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
