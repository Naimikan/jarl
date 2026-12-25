import { act, fireEvent, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { type ReactNode, useRef } from 'react';
import { describe, expect, it } from 'vitest';

import { finishClosing, stubPopoverApi } from '@/utilities/floating/hooks/popover.test-utils';

import { useDialog } from './useDialog';
import type { UseDialogProps } from '../types/Dialog.types';

const runAxe = async (container: HTMLElement) => {
  const { violations } = await axe.run(container, {
    // happy-dom does not compute layout or colors: those rules are covered in @jarl-ui/theme.
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });

  return violations.map((each) => `${each.id}: ${each.help}`);
};

stubPopoverApi();

const nextFrame = () =>
  act(async () => {
    await new Promise(requestAnimationFrame);
  });

const Dialog = ({
  children,
  label,
  ...options
}: UseDialogProps & { children?: ReactNode; label: string }) => {
  const { getCloseProps, getDescriptionProps, getDialogProps, getTitleProps, getTriggerProps } =
    useDialog(options);

  return (
    <>
      <button type="button" {...getTriggerProps()}>
        {label}
      </button>
      <div {...getDialogProps()}>
        <h2 {...getTitleProps()}>{label}</h2>
        <p {...getDescriptionProps()}>Changes apply to every project.</p>
        {children}
        <button type="button" {...getCloseProps()}>
          Close
        </button>
      </div>
    </>
  );
};

// WAI-ARIA APG Alert Dialog pattern: focus starts on the least destructive action.
const ConfirmDelete = () => {
  const cancel = useRef<HTMLButtonElement>(null);
  const { getCloseProps, getDescriptionProps, getDialogProps, getTitleProps, getTriggerProps } =
    useDialog({ initialFocus: cancel, role: 'alertdialog' });

  return (
    <>
      <button type="button" {...getTriggerProps()}>
        Delete
      </button>
      <div {...getDialogProps()}>
        <h2 {...getTitleProps()}>Delete the file?</h2>
        <p {...getDescriptionProps()}>It cannot be undone.</p>
        <button type="button" {...getCloseProps()}>
          Delete permanently
        </button>
        <button ref={cancel} type="button" {...getCloseProps()}>
          Cancel
        </button>
      </div>
    </>
  );
};

describe('useDialog accessibility', () => {
  it.each([
    ['modal', { label: 'Settings' }],
    ['non-modal', { label: 'Settings', modal: false }],
  ])('has no axe violations closed and open, %s', async (_name, props) => {
    const { container } = render(<Dialog {...props} />);

    expect(await runAxe(container)).toEqual([]);

    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    await nextFrame();

    expect(await runAxe(container)).toEqual([]);
  });

  it('has no axe violations with nested dialogs open', async () => {
    const { container } = render(
      <Dialog label="Settings">
        <Dialog label="Advanced" />
      </Dialog>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Advanced' }));
    await nextFrame();

    expect(await runAxe(container)).toEqual([]);
  });

  it('exposes the dialog with its name and description', async () => {
    render(<Dialog label="Settings" />);

    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    await nextFrame();

    const dialog = screen.getByRole('dialog', { name: 'Settings' });

    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-describedby')).toBe(
      screen.getByText('Changes apply to every project.').id,
    );
  });

  it('follows the alert dialog pattern: focus on the safe action, no dismissal from outside', async () => {
    const { container } = render(<ConfirmDelete />);

    fireEvent.click(screen.getByText('Delete'));
    await nextFrame();

    expect(screen.getByRole('alertdialog', { name: 'Delete the file?' })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByText('Cancel'));
    expect(await runAxe(container)).toEqual([]);

    fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
    fireEvent.pointerUp(document.body, { pointerType: 'mouse' });

    expect(screen.getByRole('alertdialog')).toBeTruthy();

    fireEvent.keyDown(screen.getByText('Cancel'), { key: 'Escape' });

    expect(document.activeElement).toBe(screen.getByText('Delete'));

    await finishClosing();
  });

  it('is operable with the keyboard: Tab cycles, Escape closes and focus returns', async () => {
    render(<Dialog label="Settings" />);

    const trigger = screen.getByRole('button', { name: 'Settings' });

    trigger.focus();
    fireEvent.click(trigger);
    await nextFrame();

    const close = screen.getByRole('button', { name: 'Close' });

    expect(document.activeElement).toBe(close);

    fireEvent.keyDown(close, { key: 'Tab' });

    expect(document.activeElement).toBe(close);

    fireEvent.keyDown(close, { key: 'Escape' });

    expect(document.activeElement).toBe(trigger);

    await finishClosing();
  });
});
