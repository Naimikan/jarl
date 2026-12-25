'use client';

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from '@jarl-ui/react/dialog';
import { type DialogAnimation, type DialogPlacement, dialogTheme } from '@jarl-ui/theme';

import { Button } from '@/components/wrappers/Button';

const examples: [DialogPlacement, DialogAnimation][] = [
  ['top', 'scale'],
  ['center', 'fade'],
  ['bottom-end', 'none'],
];

export const PlacementExample = () =>
  examples.map(([placement, animation]) => (
    <Dialog key={placement}>
      <DialogTrigger render={<Button />}>{placement}</DialogTrigger>
      <DialogContent {...dialogTheme({ animation, placement })}>
        <DialogTitle>
          {placement}, {animation}
        </DialogTitle>
        <div className="jarl-dialog-footer">
          <DialogClose render={<Button />}>Close</DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  ));
