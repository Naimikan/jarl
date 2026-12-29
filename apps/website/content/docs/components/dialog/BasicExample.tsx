'use client';

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@jarl-ui/react/dialog';
import { Field, FieldLabel } from '@jarl-ui/react/field';
import { Input } from '@jarl-ui/react/input';

import { Button } from '@/components/wrappers/Button';

export const BasicExample = () => (
  <Dialog>
    <DialogTrigger render={<Button>Edit profile</Button>} />
    <DialogContent>
      <DialogTitle>Edit profile</DialogTitle>
      <DialogDescription>The name is shown on your public page.</DialogDescription>
      <Field>
        <FieldLabel>Name</FieldLabel>
        <Input autoComplete="name" defaultValue="Ada Lovelace" name="name" />
      </Field>
      <div className="jarl-dialog-footer">
        <DialogClose render={<Button variant="ghost">Cancel</Button>} />
        <DialogClose render={<Button variant="solid">Save</Button>} />
      </div>
    </DialogContent>
  </Dialog>
);
