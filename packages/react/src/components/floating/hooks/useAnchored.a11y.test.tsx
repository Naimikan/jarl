import { act, fireEvent, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';

import { stubPopoverApi } from './popover.test-utils';
import { useAnchored } from './useAnchored';

stubPopoverApi();

const runAxe = async (container: HTMLElement) => {
  const { violations } = await axe.run(container, {
    // happy-dom does not compute layout or colors: those rules are covered in @jarl/theme.
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });

  return violations.map((each) => `${each.id}: ${each.help}`);
};

// WAI-ARIA APG Tooltip pattern: the trigger keeps focus and is described by the tooltip.
const Tooltip = () => {
  const { open, getFloatingProps, getTriggerProps } = useAnchored({
    openOn: ['hover', 'focus'],
    placement: 'top',
  });
  const floatingProps = getFloatingProps();
  const triggerProps = getTriggerProps();

  return (
    <>
      <button
        aria-describedby={open ? floatingProps.id : undefined}
        type="button"
        {...triggerProps}
      >
        Save
      </button>
      <div role="tooltip" {...floatingProps}>
        Saves the draft
      </div>
    </>
  );
};

// A popover with controls: a non-modal dialog that takes focus when it opens.
const Popover = () => {
  const { open, getFloatingProps, getTriggerProps } = useAnchored({
    initialFocus: 'first',
    openOn: 'click',
    placement: 'bottom-start',
  });
  const floatingProps = getFloatingProps();
  const triggerProps = getTriggerProps();

  return (
    <>
      <button
        aria-controls={floatingProps.id}
        aria-expanded={open}
        aria-haspopup="dialog"
        type="button"
        {...triggerProps}
      >
        Filters
      </button>
      <div aria-label="Filters" role="dialog" {...floatingProps}>
        <button type="button">Apply</button>
      </div>
    </>
  );
};

const nextFrame = () =>
  act(async () => {
    await new Promise(requestAnimationFrame);
  });

describe('useAnchored accessibility', () => {
  it('has no axe violations as a tooltip and as a popover, closed and open', async () => {
    const { container } = render(
      <>
        <Tooltip />
        <Popover />
      </>,
    );

    expect(await runAxe(container)).toEqual([]);

    fireEvent.focus(screen.getByText('Save'));
    fireEvent.click(screen.getByText('Filters'));

    expect(await runAxe(container)).toEqual([]);
  });

  it('shows a tooltip on focus, keeps focus on the trigger, and hides it on Escape', async () => {
    render(<Tooltip />);

    const button = screen.getByText('Save');

    button.focus();
    fireEvent.focus(button);
    await nextFrame();

    expect(button.getAttribute('aria-describedby')).toBe(screen.getByRole('tooltip').id);
    expect(document.activeElement).toBe(button);

    fireEvent.keyDown(button, { key: 'Escape' });

    expect(button.hasAttribute('aria-describedby')).toBe(false);
    expect(document.activeElement).toBe(button);
  });

  it('moves focus into a popover and back to its trigger on Escape', async () => {
    render(<Popover />);

    const button = screen.getByText('Filters');

    button.focus();
    fireEvent.click(button);
    await nextFrame();

    expect(document.activeElement).toBe(screen.getByText('Apply'));

    fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' });

    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(button);
  });
});
