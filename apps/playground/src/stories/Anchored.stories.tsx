import { useState } from 'react';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import type { Decorator, Meta, StoryObj } from '@storybook/react-vite';

import { Button } from '@jarl-ui/react/button';
import {
  type AnchoredPlacement,
  type UseAnchoredProps,
  useAnchored,
} from '@jarl-ui/react/floating';

import { expectVisible, getPage } from './play';

import './Anchored.stories.css';

interface DemoProps extends UseAnchoredProps {
  children?: React.ReactNode;
  className?: string;
  label: string;
  tooltip?: boolean;
}

const Demo = ({
  children,
  className = 'anchored-panel',
  label,
  tooltip = false,
  ...options
}: DemoProps) => {
  const { getFloatingProps, getTriggerProps } = useAnchored(options);
  const floatingProps = getFloatingProps();
  const triggerProps = getTriggerProps();
  const triggerAria = tooltip
    ? { 'aria-describedby': floatingProps.id }
    : { 'aria-expanded': floatingProps['data-state'] === 'open' };

  return (
    <>
      <Button {...triggerProps} {...triggerAria}>
        {label}
      </Button>
      <div className={className} role={tooltip ? 'tooltip' : undefined} {...floatingProps}>
        {children ?? `${floatingProps['data-side']} ${floatingProps['data-align']}`}
      </div>
    </>
  );
};

const meta = {
  title: 'Utilities/useAnchored',
  component: Demo,
  parameters: { layout: 'centered' },
  args: {
    label: 'Open',
    openOn: 'click',
    placement: 'bottom',
    flip: true,
    matchTriggerWidth: false,
    disabled: false,
    onOpenChange: fn(),
  },
} satisfies Meta<typeof Demo>;

export default meta;

type Story = StoryObj<typeof meta>;

// Story tests ignore `layout`: without room around the trigger, the panel would flip or shift.
const withRoom: Decorator = (Story) => (
  <div style={{ padding: '5rem 10rem' }}>
    <Story />
  </div>
);

export const Default: Story = {
  decorators: [withRoom],
  play: async ({ canvasElement }) => {
    const page = getPage(canvasElement);

    await userEvent.click(page.getByRole('button', { name: 'Open' }));
    await expectVisible(await page.findByText('bottom center'));
  },
};

const PLACEMENTS: AnchoredPlacement[] = [
  'top-start',
  'top',
  'top-end',
  'left',
  'bottom',
  'right',
  'bottom-start',
  'left-end',
  'bottom-end',
];

/** Every panel shows the side and alignment it measured. */
export const Placements: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => (
    <div className="anchored-grid">
      {PLACEMENTS.map((placement) => (
        <Demo defaultOpen key={placement} label={placement} placement={placement} />
      ))}
    </div>
  ),
};

/** Opens on hover and focus, after 300 ms. Escape closes it and leaves focus on the trigger. */
export const Tooltip: Story = {
  args: {
    className: 'anchored-tooltip anchored-animated',
    delay: { open: 300 },
    label: 'Hover or focus me',
    openOn: ['hover', 'focus'],
    placement: 'top',
    tooltip: true,
  },
  decorators: [withRoom],
  play: async ({ canvasElement }) => {
    const page = getPage(canvasElement);
    const trigger = page.getByRole('button', { name: 'Hover or focus me' });

    await userEvent.tab();
    await expect(trigger).toHaveFocus();
    const tooltip = await expectVisible(await page.findByRole('tooltip', {}, { timeout: 2000 }));
    await expect(tooltip).toHaveTextContent('top center');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(tooltip).not.toBeVisible());
    await expect(trigger).toHaveFocus();

    // After Escape it stays closed until neither focus nor the pointer is on the trigger.
    await userEvent.tab();
    await userEvent.hover(trigger);
    await expectVisible(tooltip);
  },
};

/** Scroll the container: the panel flips when there is no room, and hides when the trigger leaves. */
export const InScrollContainer: Story = {
  render: (args) => (
    <div className="anchored-scroll">
      <div style={{ blockSize: '10rem' }} />
      <Demo {...args} defaultOpen label="Scroll around me" />
      <div style={{ blockSize: '20rem' }} />
    </div>
  ),
};

/** `data-side` follows the panel while the page scrolls, in one jump or smoothly. */
export const SideWhileScrolling: Story = {
  args: { label: 'Scroll the page' },
  decorators: [
    (Story) => (
      <div style={{ paddingBlock: '150vh' }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const page = getPage(canvasElement);
    const trigger = page.getByRole('button', { name: 'Scroll the page' });

    trigger.scrollIntoView({ block: 'center' });
    await userEvent.click(trigger);
    const panel = await expectVisible(await page.findByText('bottom center'));
    const seen: (string | undefined)[] = [];
    const observer = new MutationObserver(() => seen.push(panel.dataset.side));

    observer.observe(panel, { attributeFilter: ['data-side'] });

    // More than the trigger and the panel together, and still with room below.
    for (const behavior of ['instant', 'smooth'] as const) {
      const scrolled = trigger.getBoundingClientRect().top + 120;

      window.scrollBy({ behavior, top: -120 });
      await waitFor(() => expect(trigger.getBoundingClientRect().top).toBeCloseTo(scrolled, 0));
      await new Promise((resolve) => setTimeout(resolve, 200));
      await expect(panel.getBoundingClientRect().top).toBeGreaterThan(scrolled);
    }

    // The trigger changes size late in a smooth scroll, when the offsets of the panel are at their oldest.
    window.scrollBy({ behavior: 'instant', top: 240 });
    await new Promise((resolve) => setTimeout(resolve, 200));
    const start = trigger.getBoundingClientRect().top;
    window.scrollBy({ behavior: 'smooth', top: -120 });
    await waitFor(() => expect(trigger.getBoundingClientRect().top).toBeGreaterThan(start + 100), {
      interval: 5,
    });
    trigger.style.inlineSize = '15rem';
    await new Promise((resolve) => setTimeout(resolve, 300));
    observer.disconnect();
    await expect(seen).toEqual([]);
    await expect(panel).toHaveAttribute('data-side', 'bottom');

    // No room below: the browser moves it above.
    trigger.scrollIntoView({ behavior: 'instant', block: 'end' });
    await waitFor(() => expect(panel).toHaveAttribute('data-side', 'top'));
    await expect(panel.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      trigger.getBoundingClientRect().top + 1,
    );
  },
};

const SharedTriggerDemo = () => {
  const popover = useAnchored({ openOn: 'click', placement: 'bottom' });
  const tooltip = useAnchored({ openOn: ['hover', 'focus'], placement: 'top' });
  const tooltipProps = tooltip.getFloatingProps();

  return (
    <>
      <Button
        {...tooltip.getTriggerProps(popover.getTriggerProps())}
        aria-describedby={tooltipProps.id}
        aria-expanded={popover.open}
      >
        Share
      </Button>
      <div className="anchored-tooltip" role="tooltip" {...tooltipProps}>
        Share this page
      </div>
      <div className="anchored-panel" {...popover.getFloatingProps()}>
        Anyone with the link can view it.
      </div>
    </>
  );
};

/** A tooltip and a popover on one button: each one is placed against it. */
export const TooltipAndPopover: Story = {
  decorators: [withRoom],
  render: () => <SharedTriggerDemo />,
  play: async ({ canvasElement }) => {
    const page = getPage(canvasElement);
    const trigger = page.getByRole('button', { name: 'Share' });

    await userEvent.click(trigger);
    const panel = await expectVisible(await page.findByText('Anyone with the link can view it.'));
    const tooltip = await expectVisible(await page.findByRole('tooltip'));
    const anchor = trigger.getBoundingClientRect();

    await expect(panel.getBoundingClientRect().top).toBeGreaterThanOrEqual(anchor.bottom - 1);
    await expect(tooltip.getBoundingClientRect().bottom).toBeLessThanOrEqual(anchor.top + 1);
  },
};

export const MatchTriggerWidth: Story = {
  args: { label: 'A rather wide trigger button', matchTriggerWidth: true },
  play: async ({ canvasElement }) => {
    const page = getPage(canvasElement);
    const trigger = page.getByRole('button', { name: 'A rather wide trigger button' });

    await userEvent.click(trigger);
    const panel = await expectVisible(await page.findByText(/^bottom/));
    await expect(panel.offsetWidth).toBe(trigger.offsetWidth);
  },
};

/** A select-like list inside a popover: Escape closes them one at a time, a click outside both closes both. */
export const Nested: Story = {
  render: (args) => (
    <Demo {...args} label="Open the popover" placement="bottom-start">
      <p style={{ margin: '0 0 0.5rem' }}>A popover with a nested element.</p>
      <Demo label="Open the list" openOn="click" placement="right-start">
        One, two, three
      </Demo>
    </Demo>
  ),
  play: async ({ canvasElement }) => {
    const page = getPage(canvasElement);

    await userEvent.click(page.getByRole('button', { name: 'Open the popover' }));
    await userEvent.click(await page.findByRole('button', { name: 'Open the list' }));
    await expectVisible(await page.findByText('One, two, three'));
  },
};

const ControlledDemo = () => {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('none yet');
  const { getFloatingProps, getTriggerProps } = useAnchored({
    open,
    openOn: ['click', 'hover'],
    onOpenChange: (next, details) => {
      setReason(details.reason);
      setOpen(next);
    },
  });

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <Button {...getTriggerProps()}>Click or hover</Button>
      <output>Last reason: {reason}</output>
      <div className="anchored-panel" {...getFloatingProps()}>
        Controlled
      </div>
    </div>
  );
};

/** Controlled, showing the reason of the last change. */
export const Controlled: Story = {
  render: () => <ControlledDemo />,
  play: async ({ canvasElement }) => {
    const page = getPage(canvasElement);

    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await expectVisible(await page.findByText('Controlled'));
  },
};
