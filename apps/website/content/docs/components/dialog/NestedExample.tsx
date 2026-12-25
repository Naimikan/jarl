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

export const NestedExample = () => (
  <Dialog>
    <DialogTrigger render={<Button />}>Open settings</DialogTrigger>
    <DialogContent>
      <DialogTitle>Settings</DialogTitle>
      <DialogDescription>Resetting asks for confirmation in a second dialog.</DialogDescription>
      <div className="jarl-dialog-footer">
        <Dialog role="alertdialog">
          <DialogTrigger render={<Button color="red" variant="outline" />}>Reset</DialogTrigger>
          <DialogContent {...dialogTheme({ animation: 'scale' })}>
            <DialogTitle>Reset every setting?</DialogTitle>
            <DialogDescription>They go back to their default values.</DialogDescription>
            <div className="jarl-dialog-footer">
              <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
              <DialogClose render={<Button color="red" />}>Reset</DialogClose>
            </div>
          </DialogContent>
        </Dialog>
        <DialogClose render={<Button />}>Close</DialogClose>
      </div>
    </DialogContent>
  </Dialog>
);
