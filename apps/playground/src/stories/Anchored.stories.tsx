import { useState } from 'react';
import { fn } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from '@jarl/react/button';
import { type AnchoredPlacement, type UseAnchoredProps, useAnchored } from '@jarl/react/floating';

import './Anchored.stories.css';

interface DemoProps extends UseAnchoredProps {
  children?: React.ReactNode;
  className?: string;
  label: string;
}

const Demo = ({ children, className = 'anchored-panel', label, ...options }: DemoProps) => {
  const { getFloatingProps, getTriggerProps } = useAnchored(options);
  const floatingProps = getFloatingProps();
  const triggerProps = getTriggerProps();

  return (
    <>
      <Button {...triggerProps}>{label}</Button>
      <div className={className} {...floatingProps}>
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

export const Default: Story = {};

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

/** Opens on hover and focus, after 300 ms. Escape closes it while hovered. */
export const Tooltip: Story = {
  args: {
    className: 'anchored-tooltip anchored-animated',
    delay: { open: 300 },
    label: 'Hover or focus me',
    openOn: ['hover', 'focus'],
    placement: 'top',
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

export const MatchTriggerWidth: Story = {
  args: { label: 'A rather wide trigger button', matchTriggerWidth: true },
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
};
