'use client';

import { useRef } from 'react';

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@jarl-ui/react/dialog';

import { Button } from '@/components/wrappers/Button';

export const AlertDialogExample = () => {
  const cancelRef = useRef<HTMLButtonElement>(null);

  return (
    <Dialog initialFocus={cancelRef} role="alertdialog">
      <DialogTrigger
        render={
          <Button color="red" variant="outline">
            Delete project
          </Button>
        }
      />
      <DialogContent>
        <DialogTitle>Delete the project?</DialogTitle>
        <DialogDescription>
          Its files and its history are deleted. This cannot be undone.
        </DialogDescription>
        <div className="jarl-dialog-footer">
          <DialogClose
            render={
              <Button ref={cancelRef} variant="ghost">
                Cancel
              </Button>
            }
          />
          <DialogClose render={<Button color="red">Delete</Button>} />
        </div>
      </DialogContent>
    </Dialog>
  );
};
