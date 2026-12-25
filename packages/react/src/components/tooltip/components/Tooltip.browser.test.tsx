import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { centerOf, HAS_TOUCH, pressAt, settle, tapAt } from '@/__tests__/input.test-utils';
import { Button } from '@/components/button';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/dialog';
import { useAnchored } from '@/utilities/floating';

import { Tooltip } from './Tooltip';
import { TooltipContent } from './TooltipContent';
import { TooltipTrigger } from './TooltipTrigger';

const button = (name: string) => page.getByRole('button', { name, exact: true }).element();
const tooltip = (text: string) => page.getByText(text, { exact: true }).element();
const isShown = (text: string) => tooltip(text).matches(':popover-open');
const expectShown = (text: string) => vi.waitFor(() => expect(isShown(text)).toBe(true));
const expectHidden = (text: string) => vi.waitFor(() => expect(isShown(text)).toBe(false));
const moveTo = (element: Element) => userEvent.pointer({ coords: centerOf(element) });

const Example = () => (
  <div style={{ padding: 100 }}>
    <button type="button">Before</button>
    <Tooltip delay={0}>
      <TooltipTrigger>Archive</TooltipTrigger>
      <TooltipContent style={{ margin: 8 }}>For 30 days</TooltipContent>
    </Tooltip>
    <button type="button">After</button>
  </div>
);

const Both = () => {
  const popover = useAnchored({ openOn: 'click' });

  return (
    <div style={{ left: 300, position: 'fixed', top: 200 }}>
      <Tooltip delay={0}>
        <TooltipTrigger render={<button type="button" {...popover.getTriggerProps()} />}>
          Share
        </TooltipTrigger>
        <TooltipContent>With a link</TooltipContent>
      </Tooltip>
      <div {...popover.getFloatingProps({ style: { margin: 0 } })}>Panel</div>
    </div>
  );
};

describe('Tooltip in a browser', () => {
  beforeEach(() => userEvent.pointer({ coords: { x: 1, y: 1 } }));

  it('stays while the pointer goes from the trigger to the message', async () => {
    render(<Example />);

    await moveTo(button('Archive'));
    await expectShown('For 30 days');
    await moveTo(tooltip('For 30 days'));
    await settle();
    expect(isShown('For 30 days')).toBe(true);

    await moveTo(button('Before'));
    await expectHidden('For 30 days');
  });

  it('does not stay open after a click, with the focus still on the trigger', async () => {
    render(<Example />);

    await moveTo(button('Archive'));
    await expectShown('For 30 days');
    await pressAt(centerOf(button('Archive')));
    await expectHidden('For 30 days');
    await settle();
    expect(isShown('For 30 days')).toBe(false);

    await moveTo(button('Before'));
    await settle();
    expect(isShown('For 30 days')).toBe(false);
  });

  it('opens on Tab and closes on the next one', async () => {
    render(<Example />);

    (button('Before') as HTMLElement).focus();
    await userEvent.keyboard('{Tab}');

    // Safari leaves buttons out of the Tab order by default.
    if (document.activeElement === button('Archive')) {
      await expectShown('For 30 days');
      await userEvent.keyboard('{Tab}');
      await expectHidden('For 30 days');
    }
  });

  it.runIf(HAS_TOUCH)('does not open on a tap', async () => {
    render(<Example />);

    await tapAt(centerOf(button('Archive')));
    await settle();

    expect(isShown('For 30 days')).toBe(false);
  });

  it('says why a disabled but focusable button is disabled', async () => {
    render(
      <div style={{ padding: 100 }}>
        <Tooltip delay={0}>
          <TooltipTrigger render={<Button disabled focusable />}>Publish</TooltipTrigger>
          <TooltipContent>The title is missing</TooltipContent>
        </Tooltip>
      </div>,
    );

    await moveTo(button('Publish'));
    await expectShown('The title is missing');
    // Nothing was pressed, so the reason stays.
    await pressAt(centerOf(button('Publish')));
    await settle();
    expect(isShown('The title is missing')).toBe(true);
  });

  it('closes on Escape before the dialog it is in', async () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Settings</DialogTitle>
          <Tooltip delay={0}>
            <TooltipTrigger>Archive</TooltipTrigger>
            <TooltipContent>For 30 days</TooltipContent>
          </Tooltip>
        </DialogContent>
      </Dialog>,
    );

    const dialog = page.getByRole('dialog', { includeHidden: true }).element();

    await moveTo(button('Archive'));
    await expectShown('For 30 days');
    await userEvent.keyboard('{Escape}');
    await expectHidden('For 30 days');
    expect(dialog.matches(':popover-open')).toBe(true);

    await userEvent.keyboard('{Escape}');
    await vi.waitFor(() => expect(dialog.matches(':popover-open')).toBe(false));
  });

  it('closes when its button opens a dialog', async () => {
    render(
      <Dialog>
        <Tooltip delay={0}>
          <TooltipTrigger render={<DialogTrigger />}>Edit</TooltipTrigger>
          <TooltipContent>Name and description</TooltipContent>
        </Tooltip>
        <DialogContent aria-label="Project">
          <button type="button">Save</button>
        </DialogContent>
      </Dialog>,
    );

    await moveTo(button('Edit'));
    await expectShown('Name and description');
    await pressAt(centerOf(button('Edit')));

    await vi.waitFor(() => expect(button('Save')).toHaveFocus());
    await expectHidden('Name and description');
  });

  it.each(['left', 'right'] as const)(
    'does not cover its trigger when it fits on neither side (%s)',
    async (placement) => {
      render(
        <div style={{ left: 380, position: 'fixed', top: 200 }}>
          <Tooltip delay={0} placement={placement}>
            <TooltipTrigger>Archive</TooltipTrigger>
            <TooltipContent style={{ margin: 8, width: 600 }}>For 30 days</TooltipContent>
          </Tooltip>
        </div>,
      );

      await moveTo(button('Archive'));
      await expectShown('For 30 days');

      const message = tooltip('For 30 days').getBoundingClientRect();
      const box = button('Archive').getBoundingClientRect();

      expect(message.bottom <= box.top || message.top >= box.bottom).toBe(true);
    },
  );

  it('does not open for a press on a field, whose focus always shows', async () => {
    const onOpenChange = vi.fn();

    render(
      <div style={{ padding: 100 }}>
        <Tooltip onOpenChange={onOpenChange}>
          <TooltipTrigger render={<input aria-label="Name" />} />
          <TooltipContent>As in your passport</TooltipContent>
        </Tooltip>
      </div>,
    );

    const field = page.getByRole('textbox').element();

    await (HAS_TOUCH ? tapAt(centerOf(field)) : pressAt(centerOf(field)));
    await vi.waitFor(() => expect(field).toHaveFocus());
    await settle();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('does not open over a dialog that a quick click opened', async () => {
    const onOpenChange = vi.fn();

    render(
      <Dialog>
        <Tooltip onOpenChange={onOpenChange}>
          <TooltipTrigger render={<DialogTrigger />}>Edit</TooltipTrigger>
          <TooltipContent>Name and description</TooltipContent>
        </Tooltip>
        <DialogContent aria-label="Project">
          <button type="button">Save</button>
        </DialogContent>
      </Dialog>,
    );

    await pressAt(centerOf(button('Edit')));
    await vi.waitFor(() => expect(button('Save')).toHaveFocus());
    await settle();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('leaves the focus alone on a press in a browser that does not focus buttons', async () => {
    render(
      <div style={{ padding: 100 }}>
        <input aria-label="Name" />
        <Tooltip delay={0}>
          <TooltipTrigger onMouseDown={(event) => event.preventDefault()}>Archive</TooltipTrigger>
          <TooltipContent style={{ margin: 8 }}>For 30 days</TooltipContent>
        </Tooltip>
      </div>,
    );

    const field = page.getByRole('textbox').element() as HTMLElement;

    field.focus();
    await moveTo(button('Archive'));
    await expectShown('For 30 days');
    // As Safari does: the press takes the focus from the field and gives it to nothing.
    button('Archive').addEventListener('mousedown', () => field.blur());
    await pressAt(centerOf(button('Archive')));
    await expectHidden('For 30 days');
    expect(field).not.toHaveFocus();
  });

  it('shares its button with a popover of useAnchored, in render', async () => {
    render(<Both />);
    await pressAt(centerOf(button('Share')));
    await expectShown('Panel');

    const { bottom } = button('Share').getBoundingClientRect();

    expect(tooltip('Panel').getBoundingClientRect().top).toBeCloseTo(bottom, 0);
  });
});
