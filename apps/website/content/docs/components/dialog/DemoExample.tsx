'use client';

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@jarl-ui/react/dialog';

import { Button } from '@/components/wrappers/Button';

/** At the top of the window: in the middle, it would be over the HTML it changes. */
export const DemoExample = () => (
  <Dialog>
    <DialogTrigger render={<Button>View invoice</Button>} />
    <DialogContent data-placement="top">
      <DialogTitle>Invoice 1042</DialogTitle>
      <DialogDescription>Paid on 3 June with the card ending in 4242.</DialogDescription>
      <div className="jarl-dialog-footer">
        <DialogClose render={<Button>Close</Button>} />
      </div>
    </DialogContent>
  </Dialog>
);
