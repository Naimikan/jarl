import { render } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';

import { useSwitch } from '../hooks/useSwitch';
import { Switch } from './Switch';
import { SwitchControl } from './SwitchControl';
import { SwitchThumb } from './SwitchThumb';

const runAxe = async (container: HTMLElement) => {
  const { violations } = await axe.run(container, {
    // happy-dom does not compute layout or colors: those rules are covered in @jarl-ui/theme.
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });

  return violations.map((each) => `${each.id}: ${each.help}`);
};

const DivSwitch = ({ children, ...props }: { children: string; defaultChecked?: boolean }) => (
  <div {...useSwitch<HTMLDivElement, typeof props>({ nativeInput: false, ...props })}>
    {children}
  </div>
);

describe('Switch accessibility (WAI-ARIA APG Switch pattern)', () => {
  it('has no axe violations in its supported states', async () => {
    const { container } = render(
      <>
        <Switch>Label as children</Switch>
        <Switch defaultChecked>On</Switch>
        <Switch disabled>Disabled</Switch>
        <Switch disabled focusable>
          Disabled but focusable
        </Switch>
        <Switch aria-describedby="error" aria-label="Backups" invalid />
        <p id="error">Backups could not be turned on.</p>
        <label className="jarl-switch-row">
          Wrapped label
          <SwitchControl>
            <Switch />
            <SwitchThumb>
              <svg viewBox="0 0 1 1" />
            </SwitchThumb>
          </SwitchControl>
        </label>
        <DivSwitch>Non native</DivSwitch>
        <DivSwitch defaultChecked>Non native, on</DivSwitch>
      </>,
    );

    expect(await runAxe(container)).toEqual([]);
  });

  it('reports a switch without an accessible name (the consumer must provide one)', async () => {
    const { container } = render(
      <SwitchControl>
        <Switch />
        <SwitchThumb>A</SwitchThumb>
      </SwitchControl>,
    );

    expect(await runAxe(container)).not.toEqual([]);
  });

  it('exposes the native state, with no aria-checked, which ARIA in HTML forbids here', () => {
    const { getByRole } = render(<Switch defaultChecked>Wi-Fi</Switch>);

    expect(getByRole('switch', { checked: true }).hasAttribute('aria-checked')).toBe(false);
  });
});
