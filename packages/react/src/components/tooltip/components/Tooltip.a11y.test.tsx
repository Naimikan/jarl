import { act, fireEvent, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { afterEach, describe, expect, it } from 'vitest';

import { finishClosing, stubPopoverApi } from '@/utilities/floating/hooks/popover.test-utils';

import { Tooltip } from './Tooltip';
import { TooltipContent } from './TooltipContent';
import { TooltipTrigger } from './TooltipTrigger';

stubPopoverApi();

const runAxe = async () => {
  const { violations } = await axe.run(document.body, {
    // happy-dom does not compute layout or colors: those rules are covered in @jarl-ui/theme.
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });

  return violations.map((each) => `${each.id}: ${each.help}`);
};

const Example = () => (
  <>
    <Tooltip>
      <TooltipTrigger aria-label="Archive">
        <svg aria-hidden="true" />
      </TooltipTrigger>
      <TooltipContent>Archive</TooltipContent>
    </Tooltip>
    <Tooltip>
      <TooltipTrigger>Publish</TooltipTrigger>
      <TooltipContent>Everyone will see it</TooltipContent>
    </Tooltip>
  </>
);

const tooltip = (name: string) => screen.getByText(name, { selector: '[role=tooltip]' });

describe('Tooltip accessibility (WAI-ARIA APG Tooltip pattern)', () => {
  afterEach(finishClosing);

  it('has no axe violations, closed and open', async () => {
    render(<Example />);
    expect(await runAxe()).toEqual([]);

    act(() => screen.getByRole('button', { name: 'Publish' }).focus());
    await act(async () => {
      await new Promise(requestAnimationFrame);
    });
    expect(await runAxe()).toEqual([]);
  });

  it('opens with the focus, which stays on the trigger, and closes on Escape and on blur', async () => {
    render(<Example />);

    const trigger = screen.getByRole('button', { name: 'Publish' });

    act(() => trigger.focus());
    expect(tooltip('Everyone will see it').getAttribute('data-state')).toBe('open');
    expect(document.activeElement).toBe(trigger);

    fireEvent.keyDown(trigger, { key: 'Escape' });
    expect(tooltip('Everyone will see it').getAttribute('data-state')).toBe('closed');
    expect(document.activeElement).toBe(trigger);

    await finishClosing();
    act(() => trigger.blur());
    act(() => trigger.focus());
    act(() => trigger.blur());
    expect(tooltip('Everyone will see it').getAttribute('data-state')).toBe('closed');
    await finishClosing();
  });

  it('reads a message once: as the name, or as the description', () => {
    render(<Example />);

    expect(screen.getByRole('button', { name: 'Archive', description: '' })).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Publish', description: 'Everyone will see it' }),
    ).toBeTruthy();
  });
});
