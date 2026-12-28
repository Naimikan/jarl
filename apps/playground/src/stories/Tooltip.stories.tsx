import { useState } from 'react';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from '@jarl-ui/react/button';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@jarl-ui/react/dialog';
import { useAnchored } from '@jarl-ui/react/floating';
import { Radio, RadioGroup } from '@jarl-ui/react/radio';
import { Tooltip, TooltipContent, type TooltipProps, TooltipTrigger } from '@jarl-ui/react/tooltip';
import { type TooltipAnimation, tooltipTheme } from '@jarl-ui/theme';

import { expectVisible, getPage } from './play';

interface StoryProps extends TooltipProps {
  animation?: TooltipAnimation;
  arrow?: boolean;
  message: string;
}

const StoryTooltip = ({ animation, arrow, message, ...props }: StoryProps) => (
  <Tooltip {...props}>
    <TooltipTrigger render={<Button>Archive</Button>} />
    <TooltipContent {...tooltipTheme({ animation, arrow })}>{message}</TooltipContent>
  </Tooltip>
);

const ArchiveIcon = () => (
  <svg
    aria-hidden="true"
    fill="none"
    height="16"
    stroke="currentColor"
    strokeWidth="1.5"
    viewBox="0 0 16 16"
    width="16"
  >
    <path d="M2 3h12v3H2zM3 6v7h10V6M6.5 9h3" />
  </svg>
);

const meta = {
  title: 'Components/Overlays/Tooltip',
  component: StoryTooltip,
  parameters: { layout: 'centered' },
  argTypes: {
    animation: { control: 'select', options: ['shift', 'fade', 'none'] },
    placement: {
      control: 'select',
      options: ['top', 'right', 'bottom', 'left'].flatMap((side) => [
        side,
        `${side}-start`,
        `${side}-end`,
      ]),
    },
  },
  args: {
    arrow: false,
    message: 'You can restore it for 30 days',
    placement: 'top',
    onOpenChange: fn(),
    onOpened: fn(),
    onClosed: fn(),
  },
} satisfies Meta<typeof StoryTooltip>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Opens a tooltip with the keyboard, so the axe check runs on it open. */
const focusTrigger = async (canvasElement: HTMLElement, name: string) => {
  const page = getPage(canvasElement);
  const trigger = page.getByRole('button', { name });

  // After a key, so the browser shows the focus.
  await userEvent.keyboard('{Shift}');
  trigger.focus();

  return { tooltip: await expectVisible(await page.findByRole('tooltip')), trigger };
};

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const { tooltip, trigger } = await focusTrigger(canvasElement, 'Archive');

    await expect(trigger).toHaveAccessibleDescription('You can restore it for 30 days');

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(tooltip).not.toBeVisible());
    await expect(trigger).toHaveFocus();

    trigger.blur();
    trigger.focus();
    await expectVisible(tooltip);
  },
};

export const WithArrow: Story = {
  args: { arrow: true, placement: 'bottom' },
  play: Default.play,
};

/** The message is the name of the button too, so it is not read twice. */
export const IconOnly: Story = {
  render: ({ animation, arrow, message: _message, ...props }) => (
    <Tooltip {...props}>
      <TooltipTrigger
        render={
          <Button aria-label="Archive">
            <ArchiveIcon />
          </Button>
        }
      />
      <TooltipContent {...tooltipTheme({ animation, arrow })}>Archive</TooltipContent>
    </Tooltip>
  ),
  play: async ({ canvasElement }) => {
    const { trigger } = await focusTrigger(canvasElement, 'Archive');

    await expect(trigger).not.toHaveAccessibleDescription();
  },
};

export const DisabledButton: Story = {
  render: ({ animation, arrow, message: _message, ...props }) => (
    <Tooltip {...props}>
      <TooltipTrigger
        render={
          <Button disabled focusable>
            Publish
          </Button>
        }
      />
      <TooltipContent {...tooltipTheme({ animation, arrow })}>
        It is already published
      </TooltipContent>
    </Tooltip>
  ),
  play: async ({ canvasElement }) => {
    await focusTrigger(canvasElement, 'Publish');
  },
};

/** The arrow keys open the message of the option they reach. */
export const RadioOptions: Story = {
  args: { placement: 'left' },
  render: ({ animation, arrow, message: _message, ...props }) => (
    <RadioGroup aria-label="Plan" defaultValue="free">
      {[
        { label: 'Free', message: 'Up to 3 projects', value: 'free' },
        { label: 'Pro', message: 'Unlimited projects', value: 'pro' },
      ].map(({ label, message, value }) => (
        <Tooltip key={value} {...props}>
          <TooltipTrigger render={<Radio value={value}>{label}</Radio>} />
          <TooltipContent {...tooltipTheme({ animation, arrow })}>{message}</TooltipContent>
        </Tooltip>
      ))}
    </RadioGroup>
  ),
  play: async ({ canvasElement }) => {
    const page = getPage(canvasElement);

    await userEvent.keyboard('{Shift}');
    page.getByRole('radio', { name: 'Free' }).focus();
    await expectVisible(await page.findByText('Up to 3 projects'));
  },
};

export const LongText: Story = {
  args: {
    arrow: true,
    message:
      'Archived projects leave the list and stop sending notifications. Anyone with the link https://example.com/projects/a-very-long-project-name-without-spaces can still read them.',
  },
  play: async ({ canvasElement }) => {
    await focusTrigger(canvasElement, 'Archive');
  },
};

/** The browser moves the message to fit, and the arrow still points at the button. */
export const AtTheEdge: Story = {
  parameters: { layout: 'fullscreen' },
  args: { arrow: true, placement: 'bottom', message: 'A message much wider than its small button' },
  play: async ({ canvasElement }) => {
    const { tooltip, trigger } = await focusTrigger(canvasElement, 'Archive');
    const box = trigger.getBoundingClientRect();
    const message = tooltip.getBoundingClientRect();
    const arrow = getComputedStyle(tooltip, '::before');
    const center =
      message.left +
      Number.parseFloat(arrow.left) +
      Number.parseFloat(arrow.marginLeft) +
      Number.parseFloat(arrow.width) / 2;

    await expect(message.left).toBeGreaterThanOrEqual(0);
    await expect(Math.abs(center - (box.left + box.width / 2))).toBeLessThan(2);
  },
};

const sides = ['top', 'right', 'bottom', 'left'] as const;

export const Sides: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 64, justifyItems: 'center', paddingBlock: 64 }}>
      {sides.map((side) => (
        <Tooltip key={side} open placement={side}>
          <TooltipTrigger render={<Button>{side}</Button>} />
          <TooltipContent {...tooltipTheme({ arrow: true })}>It is {side}</TooltipContent>
        </Tooltip>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const page = getPage(canvasElement);

    for (const side of sides) {
      const tooltip = await expectVisible(await page.findByText(`It is ${side}`));

      await waitFor(() => expect(tooltip).toHaveAttribute('data-side', side));
    }
  },
};

/** Escape closes the tooltip first, and then the dialog. */
export const InsideDialog: Story = {
  render: ({ message, animation, arrow, ...props }) => (
    <Dialog>
      <DialogTrigger render={<Button>Open the dialog</Button>} />
      <DialogContent>
        <DialogTitle>Project</DialogTitle>
        <div className="jarl-dialog-footer">
          <Tooltip {...props}>
            <TooltipTrigger render={<Button data-variant="outline">Archive</Button>} />
            <TooltipContent {...tooltipTheme({ animation, arrow })}>{message}</TooltipContent>
          </Tooltip>
        </div>
      </DialogContent>
    </Dialog>
  ),
  play: async ({ canvasElement }) => {
    const page = getPage(canvasElement);

    page.getByRole('button', { name: 'Open the dialog' }).focus();
    await userEvent.keyboard('{Enter}');

    const dialog = await page.findByRole('dialog', { name: 'Project' });

    // The first control of the dialog takes the focus, and shows its tooltip.
    const tooltip = await expectVisible(await page.findByRole('tooltip'));

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(tooltip).not.toBeVisible());
    await expectVisible(dialog);

    const trigger = page.getByRole('button', { name: 'Archive' });

    trigger.blur();
    trigger.focus();
    await expectVisible(tooltip);
  },
};

const PopoverDemo = (props: TooltipProps) => {
  const { getFloatingProps, getTriggerProps, open } = useAnchored({
    defaultOpen: true,
    openOn: 'click',
    placement: 'bottom',
  });

  return (
    <>
      <Button {...getTriggerProps()} aria-expanded={open}>
        Share
      </Button>
      <div {...getFloatingProps()} aria-label="Share" role="dialog">
        <Tooltip {...props}>
          <TooltipTrigger render={<Button>Copy link</Button>} />
          <TooltipContent {...tooltipTheme({ arrow: true })}>
            Anyone with it can read
          </TooltipContent>
        </Tooltip>
      </div>
    </>
  );
};

/** Escape closes the tooltip and leaves the popover open. */
export const InsidePopover: Story = {
  render: ({ message: _message, animation: _animation, arrow: _arrow, ...props }) => (
    <PopoverDemo {...props} />
  ),
  play: async ({ canvasElement }) => {
    const { tooltip, trigger } = await focusTrigger(canvasElement, 'Copy link');

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(tooltip).not.toBeVisible());
    await expect(getPage(canvasElement).getByRole('dialog', { name: 'Share' })).toBeVisible();

    trigger.blur();
    trigger.focus();
    await expectVisible(tooltip);
  },
};

export const RightToLeft: Story = {
  args: { arrow: true, message: 'يمكنك استعادته خلال 30 يومًا', placement: 'bottom-start' },
  decorators: [
    (StoryComponent) => (
      <div dir="rtl" lang="ar">
        <StoryComponent />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    await focusTrigger(canvasElement, 'Archive');
  },
};

const CopyDemo = (props: TooltipProps) => {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  return (
    <>
      <Tooltip
        {...props}
        onOpenChange={(next, { reason }) => {
          setOpen(next);

          if (reason !== 'trigger-press') {
            setCopied(false);
          }
        }}
        open={open || copied}
      >
        <TooltipTrigger render={<Button onClick={() => setCopied(true)}>Copy link</Button>} />
        <TooltipContent>{copied ? 'Link copied' : 'Anyone with it can read'}</TooltipContent>
      </Tooltip>
      <span role="status" style={{ position: 'absolute', clipPath: 'inset(50%)' }}>
        {copied ? 'Link copied' : ''}
      </span>
    </>
  );
};

/** A press closes a tooltip: a controlled one can stay to confirm what it did. */
export const Controlled: Story = {
  render: ({ message: _message, animation: _animation, arrow: _arrow, ...props }) => (
    <CopyDemo {...props} />
  ),
  play: async ({ canvasElement }) => {
    const { tooltip } = await focusTrigger(canvasElement, 'Copy link');

    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(tooltip).toHaveTextContent('Link copied'));
    await expectVisible(tooltip);

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(tooltip).not.toBeVisible());

    await userEvent.keyboard('{Enter}');
    await expectVisible(tooltip);
  },
};
