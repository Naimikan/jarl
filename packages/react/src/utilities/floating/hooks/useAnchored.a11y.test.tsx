import { act, fireEvent, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';

import { finishClosing, stubPopoverApi } from './popover.test-utils';
import { useAnchored } from './useAnchored';

stubPopoverApi();

const runAxe = async (container: HTMLElement) => {
  const { violations } = await axe.run(container, {
    // happy-dom does not compute layout or colors: those rules are covered in @jarl-ui/theme.
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });

  return violations.map((each) => `${each.id}: ${each.help}`);
};

// WAI-ARIA APG Tooltip pattern: the trigger keeps focus and is described by the tooltip, also while
// it is closed, so the description is there as soon as the trigger takes focus.
const Tooltip = () => {
  const { getFloatingProps, getTriggerProps } = useAnchored({
    delay: 400,
    openOn: ['hover', 'focus'],
    placement: 'top',
  });
  const floatingProps = getFloatingProps();
  const triggerProps = getTriggerProps();

  return (
    <>
      <button aria-describedby={floatingProps.id} type="button" {...triggerProps}>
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
    closeOnFocusOut: true,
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
      <button type="button">After</button>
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
    await nextFrame();

    expect(await runAxe(container)).toEqual([]);
  });

  it('shows a tooltip on focus right away, despite its delay, and hides it on Escape', async () => {
    render(<Tooltip />);

    const button = screen.getByText('Save');

    act(() => button.focus());
    fireEvent.focus(button);
    await nextFrame();

    const tooltip = screen.getByRole('tooltip', { hidden: true });

    expect(tooltip.dataset.state).toBe('open');
    expect(button.getAttribute('aria-describedby')).toBe(tooltip.id);
    expect(document.activeElement).toBe(button);

    fireEvent.keyDown(button, { key: 'Escape' });

    expect(tooltip.dataset.state).toBe('closed');
    expect(document.activeElement).toBe(button);

    await finishClosing();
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

    await finishClosing();
  });

  it('closes a popover when Tab moves focus past its last control', async () => {
    render(<Popover />);

    const button = screen.getByText('Filters');

    button.focus();
    fireEvent.click(button);
    await nextFrame();

    fireEvent.blur(screen.getByText('Apply'), { relatedTarget: screen.getByText('After') });

    expect(button.getAttribute('aria-expanded')).toBe('false');

    await finishClosing();
  });
});
