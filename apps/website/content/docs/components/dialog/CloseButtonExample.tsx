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
    <DialogTrigger render={<Button>Show the changes</Button>} />
    <DialogContent>
      <DialogTitle>What is new</DialogTitle>
      <DialogDescription>
        Dialogs now close with Escape and a press on the backdrop.
      </DialogDescription>
      <DialogClose
        render={
          <Button aria-label="Close" className="dialog-example__close" variant="ghost">
            <IconX aria-hidden size={16} />
          </Button>
        }
      />
    </DialogContent>
  </Dialog>
);
