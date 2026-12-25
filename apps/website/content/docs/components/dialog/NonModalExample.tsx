'use client';

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@jarl-ui/react/dialog';
import { dialogTheme } from '@jarl-ui/theme';

import { Button } from '@/components/wrappers/Button';

export const NonModalExample = () => (
  <Dialog closeOnOutsidePress={false} modal={false}>
    <DialogTrigger render={<Button />}>Open the notes</DialogTrigger>
    <DialogContent {...dialogTheme({ placement: 'bottom-end' })}>
      <DialogTitle>Notes</DialogTitle>
      <DialogDescription>The page stays usable while this is open.</DialogDescription>
      <div className="jarl-dialog-footer">
        <DialogClose render={<Button />}>Close</DialogClose>
      </div>
    </DialogContent>
  </Dialog>
);
