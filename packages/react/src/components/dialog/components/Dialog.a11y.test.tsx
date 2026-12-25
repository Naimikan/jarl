import { act, fireEvent, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';

import { finishClosing, stubPopoverApi } from '@/utilities/floating/hooks/popover.test-utils';

import { Dialog } from './Dialog';
import { DialogClose } from './DialogClose';
import { DialogContent } from './DialogContent';
import { DialogDescription } from './DialogDescription';
import { DialogTitle } from './DialogTitle';
import { DialogTrigger } from './DialogTrigger';

stubPopoverApi();

const nextFrame = () =>
  act(async () => {
    await new Promise(requestAnimationFrame);
  });

const runAxe = async (container: HTMLElement) => {
  const { violations } = await axe.run(container, {
    // happy-dom does not compute layout or colors: those rules are covered in @jarl-ui/theme.
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });

  return violations.map((each) => `${each.id}: ${each.help}`);
};

const Example = () => (
  <Dialog>
    <DialogTrigger>Delete</DialogTrigger>
    <DialogContent>
      <DialogTitle>Delete the file?</DialogTitle>
      <DialogDescription>It cannot be undone.</DialogDescription>
      <DialogClose>Cancel</DialogClose>
    </DialogContent>
  </Dialog>
);

// The hook's keyboard and focus behavior is covered in useDialog.a11y.test.tsx.
describe('Dialog accessibility (WAI-ARIA APG Dialog pattern)', () => {
  it('has no axe violations, closed and open', async () => {
    const { container } = render(<Example />);

    expect(await runAxe(container)).toEqual([]);

    fireEvent.click(screen.getByText('Delete'));
    await nextFrame();

    expect(await runAxe(document.body)).toEqual([]);
  });

  it('moves focus inside on open and back to the trigger on Escape', async () => {
    render(<Example />);

    const trigger = screen.getByText('Delete');

    trigger.focus();
    fireEvent.click(trigger);
    await nextFrame();

    expect(document.activeElement).toBe(screen.getByText('Cancel'));

    fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' });

    expect(document.activeElement).toBe(trigger);

    await finishClosing();
  });
});
