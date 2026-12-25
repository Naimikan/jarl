import { render } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';

import { useButton } from '../hooks/useButton';
import { Button } from './Button';

const runAxe = async (container: HTMLElement) => {
  const { violations } = await axe.run(container, {
    // happy-dom does not compute layout or colors: those rules are covered in @jarl-ui/theme.
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });

  return violations.map((each) => `${each.id}: ${each.help}`);
};

const NonNativeButton = ({ children, ...props }: { children: string; disabled?: boolean }) => {
  const buttonProps = useButton({ nativeButton: false, ...props });

  return <div {...buttonProps}>{children}</div>;
};

describe('Button accessibility (WAI-ARIA APG Button pattern)', () => {
  it('has no axe violations in its supported states', async () => {
    const { container } = render(
      <>
        <Button>Save</Button>
        <Button disabled>Disabled</Button>
        <Button disabled focusable>
          Disabled but focusable
        </Button>
        <Button aria-label="Close" />
        <Button aria-pressed="true">Toggle</Button>
        <Button aria-expanded="false" aria-haspopup="menu">
          Menu
        </Button>
        <NonNativeButton>Non native</NonNativeButton>
        <NonNativeButton disabled>Non native disabled</NonNativeButton>
      </>,
    );

    expect(await runAxe(container)).toEqual([]);
  });

  it('reports a button without an accessible name (the consumer must provide one)', async () => {
    const { container } = render(<Button />);

    expect(await runAxe(container)).toEqual(['button-name: Buttons must have discernible text']);
  });

  it('keeps focusable disabled buttons in the tab order and exposes the state with aria-disabled', () => {
    const { getByRole } = render(
      <Button disabled focusable>
        Save
      </Button>,
    );
    const button = getByRole('button');

    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(button.hasAttribute('disabled')).toBe(false);
    expect(button.tabIndex).toBe(0);
  });
});
