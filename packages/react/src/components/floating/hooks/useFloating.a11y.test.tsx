import { act, fireEvent, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { useFloating } from './useFloating';

const runAxe = async (container: HTMLElement) => {
  const { violations } = await axe.run(container, {
    // happy-dom does not compute layout or colors: those rules are covered in @jarl/theme.
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });

  return violations.map((each) => `${each.id}: ${each.help}`);
};

// happy-dom has no Popover API: keep the shown state on the element, as the browser does.
const shown = new WeakSet<Element>();
const originalMatches = Element.prototype.matches;

beforeEach(() => {
  HTMLElement.prototype.showPopover = function showPopover() {
    shown.add(this);
  };
  HTMLElement.prototype.hidePopover = function hidePopover() {
    shown.delete(this);
  };
  Element.prototype.matches = function matches(this: Element, selector: string) {
    return selector === ':popover-open' ? shown.has(this) : originalMatches.call(this, selector);
  } as typeof originalMatches;
});

afterEach(() => {
  Element.prototype.matches = originalMatches;
  Reflect.deleteProperty(HTMLElement.prototype, 'showPopover');
  Reflect.deleteProperty(HTMLElement.prototype, 'hidePopover');
});

// A disclosure: the pattern the docs show, with the ARIA the hook leaves to the consumer.
const Panel = ({ children, label }: { children?: React.ReactNode; label: string }) => {
  const { open, setOpen, getFloatingProps, getTriggerProps } = useFloating();
  const floatingProps = getFloatingProps();
  const triggerProps = getTriggerProps();

  return (
    <>
      <button
        {...triggerProps}
        aria-controls={floatingProps.id}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        type="button"
      >
        {label}
      </button>
      <section aria-label={label} {...floatingProps}>
        <button type="button">Inside {label}</button>
        {children}
      </section>
    </>
  );
};

const nextFrame = () =>
  act(async () => {
    await new Promise(requestAnimationFrame);
  });

const pressEscape = () =>
  fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });

describe('useFloating accessibility', () => {
  it('has no axe violations closed and open, nested', async () => {
    const { container } = render(
      <Panel label="Settings">
        <Panel label="Advanced" />
      </Panel>,
    );

    expect(await runAxe(container)).toEqual([]);

    fireEvent.click(screen.getByText('Settings'));
    fireEvent.click(screen.getByText('Advanced'));

    expect(await runAxe(container)).toEqual([]);
  });

  it('keeps the element right after its trigger in the DOM, so Tab reaches it next', () => {
    render(<Panel label="Settings" />);

    const trigger = screen.getByText('Settings');

    expect(trigger.nextElementSibling).toBe(screen.getByRole('region', { name: 'Settings' }));
  });

  it('closes nested elements one Escape at a time, giving focus back to each trigger', async () => {
    render(
      <Panel label="Settings">
        <Panel label="Advanced" />
      </Panel>,
    );

    const outerTrigger = screen.getByText('Settings');

    outerTrigger.focus();
    fireEvent.click(outerTrigger);
    await nextFrame();

    const innerTrigger = screen.getByText('Advanced');

    innerTrigger.focus();
    fireEvent.click(innerTrigger);
    await nextFrame();
    screen.getByText('Inside Advanced').focus();

    pressEscape();
    await nextFrame();

    expect(innerTrigger.getAttribute('aria-expanded')).toBe('false');
    expect(outerTrigger.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(innerTrigger);

    pressEscape();
    await nextFrame();

    expect(outerTrigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(outerTrigger);
  });

  it('hides the element from assistive technologies once closed', async () => {
    render(<Panel label="Settings" />);

    fireEvent.click(screen.getByText('Settings'));
    await nextFrame();
    fireEvent.click(screen.getByText('Settings'));
    await nextFrame();

    const panel = screen.getByRole('region', { hidden: true, name: 'Settings' });

    // The browser's `display: none` for a closed popover hides it; here, it is not shown.
    expect(panel.matches(':popover-open')).toBe(false);
    expect(panel.dataset.state).toBe('closed');
  });
});
