import { useState } from 'react';
import { createPortal } from 'react-dom';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from '@jarl-ui/react/button';
import { type UseFloatingProps, useFloating } from '@jarl-ui/react/floating';

import { expectVisible, getPage } from './play';

import './Floating.stories.css';

interface PanelProps extends UseFloatingProps {
  children?: React.ReactNode;
  className?: string;
  label: string;
  /** Where the panel sits, so nested panels do not cover each other. */
  offset?: number;
}

const Panel = ({ children, className = '', label, offset = 0, ...options }: PanelProps) => {
  const { open, setOpen, getFloatingProps, getTriggerProps } = useFloating(options);
  const floatingProps = getFloatingProps();
  const triggerProps = getTriggerProps();

  return (
    <>
      <Button
        {...triggerProps}
        aria-controls={floatingProps.id}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        Open {label}
      </Button>
      <section
        aria-label={label}
        className={`story-panel ${className}`}
        style={{ translate: `${offset}rem ${offset}rem` }}
        {...floatingProps}
      >
        <p>{label}</p>
        {children}
        <Button onClick={() => setOpen(false)}>Close {label}</Button>
      </section>
    </>
  );
};

const meta = {
  title: 'Utilities/useFloating',
  component: Panel,
  parameters: { layout: 'centered' },
  args: {
    label: 'Panel',
    closeOnEscape: true,
    closeOnOutsidePress: true,
    lockScroll: false,
    restoreFocus: true,
    onOpenChange: fn(),
    onOpened: fn(),
    onClosed: fn(),
  },
} satisfies Meta<typeof Panel>;

export default meta;

type Story = StoryObj<typeof meta>;

const openPanel = async (canvasElement: HTMLElement, label: string) => {
  const page = getPage(canvasElement);

  await userEvent.click(page.getByRole('button', { name: `Open ${label}` }));
  return expectVisible(await page.findByRole('region', { name: label }));
};

/** Escape closes the panel and gives focus back to the trigger. The story leaves it open for axe. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const page = getPage(canvasElement);
    const trigger = page.getByRole('button', { name: 'Open Panel' });
    const panel = await openPanel(canvasElement, 'Panel');

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(panel).not.toBeVisible());
    await expect(trigger).toHaveFocus();

    await userEvent.keyboard('{Enter}');
    await expectVisible(panel);
  },
};

/** Three levels. Escape closes them one at a time, the last opened first; a click closes every panel it is outside of. */
export const Nested: Story = {
  render: (args) => (
    <Panel {...args} label="First panel">
      <Panel label="Second panel" offset={3}>
        <Panel label="Third panel" offset={6} />
      </Panel>
    </Panel>
  ),
  play: async ({ canvasElement }) => {
    for (const label of ['First panel', 'Second panel', 'Third panel']) {
      await openPanel(canvasElement, label);
    }
  },
};

/** The second panel ignores Escape and clicks outside, so it also keeps the first one open. */
export const ClosingOnlyOnRequest: Story = {
  render: (args) => (
    <Panel {...args} label="First panel">
      <Panel closeOnEscape={false} closeOnOutsidePress={false} label="Second panel" offset={3} />
    </Panel>
  ),
  play: async ({ canvasElement }) => {
    const first = await openPanel(canvasElement, 'First panel');
    const second = await openPanel(canvasElement, 'Second panel');

    await userEvent.keyboard('{Escape}');
    await userEvent.click(document.body);
    await expect(second).toHaveAttribute('data-state', 'open');
    await expect(first).toHaveAttribute('data-state', 'open');
  },
};

/** The page behind stops scrolling until the last panel that locks it closes. */
export const LockScroll: Story = {
  args: { lockScroll: true },
  render: (args) => (
    <div style={{ blockSize: '200vh', paddingBlockStart: '2rem' }}>
      <Panel {...args} label="First panel">
        <Panel label="Second panel" lockScroll offset={3} />
      </Panel>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const page = getPage(canvasElement);

    await openPanel(canvasElement, 'First panel');
    const second = await openPanel(canvasElement, 'Second panel');
    await userEvent.click(page.getByRole('button', { name: 'Close Second panel' }));
    await waitFor(() => expect(second).not.toBeVisible());
    await expect(document.documentElement).toHaveStyle({ overflow: 'hidden' });

    await userEvent.click(page.getByRole('button', { name: 'Close First panel' }));
    await waitFor(() => expect(document.documentElement).not.toHaveStyle({ overflow: 'hidden' }));

    await openPanel(canvasElement, 'First panel');
    await openPanel(canvasElement, 'Second panel');
  },
};

/** The page scrolls with the `overflow` of its `<body>`: it stays where it was while it is locked. */
export const LockScrollOnBody: Story = {
  args: { label: 'Panel', lockScroll: true },
  render: (args) => (
    <>
      <style>{'html, body { block-size: 100%; } body { overflow-x: hidden; }'}</style>
      <div style={{ blockSize: '300vh', paddingBlockStart: '150vh' }}>
        <Panel {...args} />
      </div>
    </>
  ),
  play: async ({ canvasElement }) => {
    const page = getPage(canvasElement);
    const trigger = page.getByRole('button', { name: 'Open Panel' });

    trigger.scrollIntoView({ behavior: 'instant', block: 'center' });
    const { scrollY } = window;
    const { top } = trigger.getBoundingClientRect();
    await expect(scrollY).toBeGreaterThan(0);

    await openPanel(canvasElement, 'Panel');
    await expect(window.scrollY).toBe(scrollY);
    await expect(trigger.getBoundingClientRect().top).toBe(top);
    await expect(document.documentElement).toHaveStyle({ overflow: 'hidden' });
    // The body is not a scroll container of its own: it does not scroll instead of the page.
    document.body.scrollTop = 10;
    await expect(document.body.scrollTop).toBe(0);

    await userEvent.click(page.getByRole('button', { name: 'Close Panel' }));
    await waitFor(() => expect(document.documentElement).not.toHaveStyle({ overflow: 'hidden' }));
    await expect(window.scrollY).toBe(scrollY);

    await openPanel(canvasElement, 'Panel');
  },
};

/** Focus moves to the first focusable element on opening, and back to the trigger on closing. */
export const FocusFirst: Story = {
  args: { initialFocus: 'first', label: 'Focused panel' },
  play: async ({ canvasElement }) => {
    const page = getPage(canvasElement);
    const panel = await openPanel(canvasElement, 'Focused panel');
    const close = page.getByRole('button', { name: 'Close Focused panel' });

    await waitFor(() => expect(close).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    await waitFor(() =>
      expect(page.getByRole('button', { name: 'Open Focused panel' })).toHaveFocus(),
    );
    await userEvent.keyboard('{Enter}');
    await expectVisible(panel);
  },
};

export const Animated: Story = {
  args: { className: 'story-panel--animated', label: 'Animated panel' },
  play: async ({ canvasElement }) => {
    await openPanel(canvasElement, 'Animated panel');
  },
};

/** The panel is rendered inside a scroll container, but the top layer keeps it outside its overflow. */
export const InScrollContainer: Story = {
  render: (args) => (
    <div className="story-scroll">
      <p>Scroll down.</p>
      <div style={{ blockSize: '12rem' }} />
      <Panel {...args} label="Panel in a scroll container" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await openPanel(canvasElement, 'Panel in a scroll container');
  },
};

const ControlledPanel = () => {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('none yet');
  const { getFloatingProps, getTriggerProps } = useFloating({
    open,
    onOpenChange: (next, details) => {
      setReason(details.reason);
      setOpen(next);
    },
  });

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <Button {...getTriggerProps({ onClick: () => setOpen(!open) })} aria-expanded={open}>
        Toggle
      </Button>
      <output>Last reason: {reason}</output>
      <section aria-label="Controlled panel" className="story-panel" {...getFloatingProps()}>
        <p>Controlled panel</p>
      </section>
    </div>
  );
};

/** Controlled with `open` and `onOpenChange`, showing the reason of the last change. */
export const Controlled: Story = {
  render: () => <ControlledPanel />,
  play: async ({ canvasElement }) => {
    const page = getPage(canvasElement);
    const trigger = page.getByRole('button', { name: 'Toggle' });

    await userEvent.click(trigger);
    const panel = await expectVisible(
      await page.findByRole('region', { name: 'Controlled panel' }),
    );
    await userEvent.keyboard('{Escape}');
    await expect(await page.findByText('Last reason: escape')).toBeVisible();
    await waitFor(() => expect(panel).not.toBeVisible());

    await userEvent.click(trigger);
    await expectVisible(panel);
  },
};

const IframeDemo = (props: PanelProps) => {
  const [body, setBody] = useState<HTMLElement | null>(null);

  return (
    <>
      <iframe
        ref={(frame) => setBody(frame?.contentDocument?.body ?? null)}
        style={{ blockSize: '20rem', inlineSize: 'min(30rem, 80vw)' }}
        title="Preview"
      />
      {body &&
        createPortal(
          <main>
            <Panel {...props} />
            <button type="button">Elsewhere</button>
          </main>,
          body,
        )}
    </>
  );
};

/** Rendered into the document of an iframe, whose elements come from another realm. */
export const CloseOnFocusOutInIframe: Story = {
  args: { closeOnFocusOut: true, initialFocus: 'first' },
  render: (args) => <IframeDemo {...args} />,
  play: async ({ canvasElement }) => {
    const frame = await getPage(canvasElement).findByTitle<HTMLIFrameElement>('Preview');
    const document = frame.contentDocument as Document;
    const page = within(document.body);

    (await page.findByRole('button', { name: 'Open Panel' })).click();
    const close = await page.findByRole('button', { name: 'Close Panel' });
    await waitFor(() => expect(document.activeElement).toBe(close));

    const elsewhere = page.getByRole('button', { name: 'Elsewhere' });
    elsewhere.focus();
    await waitFor(() => expect(close).not.toBeVisible());
    await expect(document.activeElement).toBe(elsewhere);
  },
};
