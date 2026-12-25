'use client';

import { IconX } from '@tabler/icons-react';

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@jarl-ui/react/dialog';

import { Button } from '@/components/wrappers/Button';

export const CloseButtonExample = () => (
  <Dialog>
    <DialogTrigger render={<Button />}>Show the changes</DialogTrigger>
    <DialogContent>
      <DialogTitle>What is new</DialogTitle>
      <DialogDescription>
        Dialogs now close with Escape and a press on the backdrop.
      </DialogDescription>
      <DialogClose
        aria-label="Close"
        className="dialog-example__close"
        render={<Button variant="ghost" />}
      >
        <IconX aria-hidden size={16} />
      </DialogClose>
    </DialogContent>
  </Dialog>
);
