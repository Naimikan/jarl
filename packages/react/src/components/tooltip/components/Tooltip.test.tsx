import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Button } from '@/components/button';
import { Dialog, DialogContent, DialogTrigger } from '@/components/dialog';
import { stubPopoverApi } from '@/utilities/floating/hooks/popover.test-utils';

import { Tooltip } from './Tooltip';
import { TooltipContent } from './TooltipContent';
import { TooltipTrigger } from './TooltipTrigger';

stubPopoverApi();

const tooltip = () => screen.getByRole('tooltip', { hidden: true });

describe('Tooltip', () => {
  it('renders a button and a hidden message next to it', () => {
    render(
      <Tooltip>
        <TooltipTrigger>Archive</TooltipTrigger>
        <TooltipContent>For 30 days</TooltipContent>
      </Tooltip>,
    );

    const trigger = screen.getByRole('button', { name: 'Archive' });

    expect(trigger.getAttribute('type')).toBe('button');
    expect(trigger.hasAttribute('class')).toBe(false);
    expect(tooltip().tagName).toBe('SPAN');
    expect(tooltip().getAttribute('popover')).toBe('manual');
    expect(tooltip().getAttribute('data-state')).toBe('closed');
    expect(screen.getByRole('button', { name: 'Archive', description: 'For 30 days' })).toBe(
      trigger,
    );
  });

  it('forwards the ref, the class name and the other props of each part', () => {
    const triggerRef = createRef<HTMLElement>();
    const contentRef = createRef<HTMLSpanElement>();

    render(
      <Tooltip id="tip">
        <TooltipTrigger className="mine" data-testid="trigger" ref={triggerRef} type="submit">
          Archive
        </TooltipTrigger>
        <TooltipContent className="wide" data-arrow lang="en" ref={contentRef}>
          For 30 days
        </TooltipContent>
      </Tooltip>,
    );

    expect(triggerRef.current).toBe(screen.getByTestId('trigger'));
    expect(triggerRef.current?.getAttribute('type')).toBe('submit');
    expect(triggerRef.current?.className).toBe('mine');
    expect(contentRef.current).toBe(tooltip());
    expect(tooltip().className).toBe('jarl-tooltip wide');
    expect(tooltip().getAttribute('id')).toBe('tip');
    expect(tooltip().getAttribute('data-arrow')).toBe('true');
    expect(tooltip().getAttribute('lang')).toBe('en');
  });

  it('describes the element in render, which keeps its own props', () => {
    render(
      <Tooltip id="tip">
        <TooltipTrigger render={<a aria-describedby="note" href="/help" />}>Help</TooltipTrigger>
        <TooltipContent>Opens the guide</TooltipContent>
      </Tooltip>,
    );

    const link = screen.getByRole('link', { name: 'Help' });

    expect(link.getAttribute('href')).toBe('/help');
    expect(link.hasAttribute('type')).toBe(false);
    expect(link.getAttribute('aria-describedby')).toBe('note tip');
  });

  it('shares its button with a dialog', () => {
    render(
      <Dialog>
        <Tooltip id="tip">
          <TooltipTrigger render={<DialogTrigger render={<Button aria-describedby="note" />} />}>
            Edit
          </TooltipTrigger>
          <TooltipContent>Name and description</TooltipContent>
        </Tooltip>
        <DialogContent aria-label="Project" />
      </Dialog>,
    );

    const button = screen.getByRole('button', { name: 'Edit' });

    expect(button.className).toBe('jarl-button');
    expect(button.getAttribute('aria-haspopup')).toBe('dialog');
    expect(button.getAttribute('aria-describedby')).toBe('note tip');
  });

  it.each([
    ['TooltipTrigger', <TooltipTrigger key="t">Archive</TooltipTrigger>],
    ['TooltipContent', <TooltipContent key="c">For 30 days</TooltipContent>],
  ])('throws when %s is outside a Tooltip', (part, element) => {
    // React logs the error it throws again.
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => render(element)).toThrow(`Jarl: ${part} must be used inside a Tooltip.`);
    vi.restoreAllMocks();
  });
});
