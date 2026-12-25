import { render } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';

import { useCheckbox } from '../hooks/useCheckbox';
import { Checkbox } from './Checkbox';

const runAxe = async (container: HTMLElement) => {
  const { violations } = await axe.run(container, {
    // happy-dom does not compute layout or colors: those rules are covered in @jarl-ui/theme.
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });

  return violations.map((each) => `${each.id}: ${each.help}`);
};

const NonNativeCheckbox = ({
  children,
  ...props
}: {
  children: string;
  defaultChecked?: boolean;
  disabled?: boolean;
  focusable?: boolean;
  indeterminate?: boolean;
  invalid?: boolean;
}) => {
  const checkboxProps = useCheckbox<HTMLDivElement, typeof props>({ nativeInput: false, ...props });

  return <div {...checkboxProps}>{children}</div>;
};

describe('Checkbox accessibility (WAI-ARIA APG Checkbox pattern)', () => {
  it('has no axe violations in its supported states', async () => {
    const { container } = render(
      <>
        <Checkbox>Label as children</Checkbox>
        <Checkbox>
          I accept the <a href="#terms">terms</a>
        </Checkbox>
        <Checkbox defaultChecked indeterminate>
          Label as children, indeterminate
        </Checkbox>
        <label>
          <Checkbox /> Wrapped label
        </label>
        <Checkbox id="with-for" />
        <label htmlFor="with-for">Label with htmlFor</label>
        <label>
          <Checkbox defaultChecked /> Checked
        </label>
        <label>
          <Checkbox disabled /> Disabled
        </label>
        <label>
          <Checkbox disabled focusable /> Disabled but focusable
        </label>
        <label>
          <Checkbox indeterminate /> Indeterminate
        </label>
        <Checkbox aria-describedby="error" aria-label="Accept the terms" invalid />
        <p id="error">You must accept the terms.</p>
        <NonNativeCheckbox>Non native</NonNativeCheckbox>
        <NonNativeCheckbox defaultChecked>Non native checked</NonNativeCheckbox>
        <NonNativeCheckbox indeterminate>Non native indeterminate</NonNativeCheckbox>
        <NonNativeCheckbox disabled>Non native disabled</NonNativeCheckbox>
        <NonNativeCheckbox disabled focusable>
          Non native disabled but focusable
        </NonNativeCheckbox>
        <NonNativeCheckbox invalid>Non native invalid</NonNativeCheckbox>
      </>,
    );

    expect(await runAxe(container)).toEqual([]);
  });

  it('reports a checkbox without an accessible name (the consumer must provide one)', async () => {
    const { container } = render(<Checkbox />);

    expect(await runAxe(container)).toContain('label: Form elements must have labels');
  });

  it('keeps focusable disabled checkboxes in the tab order and exposes the state with aria-disabled', () => {
    const { getByRole } = render(<Checkbox aria-label="Accept" disabled focusable />);
    const checkbox = getByRole('checkbox') as HTMLInputElement;

    expect(checkbox.getAttribute('aria-disabled')).toBe('true');
    expect(checkbox.disabled).toBe(false);
    expect(checkbox.tabIndex).toBe(0);
  });

  it('takes its name from the children, links included', () => {
    const { getByRole } = render(
      <Checkbox>
        I accept the <a href="#terms">terms</a>
      </Checkbox>,
    );

    expect(getByRole('checkbox', { name: 'I accept the terms' })).toBeDefined();
    expect(getByRole('link', { name: 'terms' })).toBeDefined();
  });

  it('is announced as checked and mixed from the native state (no ARIA on the input)', () => {
    const { getAllByRole } = render(
      <>
        <Checkbox defaultChecked>Checked</Checkbox>
        <Checkbox indeterminate>Mixed</Checkbox>
      </>,
    );
    const [checked, mixed] = getAllByRole('checkbox') as [HTMLInputElement, HTMLInputElement];

    expect(checked.checked).toBe(true);
    expect(mixed.indeterminate).toBe(true);
    expect(checked.hasAttribute('aria-checked')).toBe(false);
    expect(mixed.hasAttribute('aria-checked')).toBe(false);
  });

  it('uses the native mixed state for indeterminate, not aria-checked', () => {
    const { getByRole } = render(<Checkbox aria-label="All" indeterminate />);
    const checkbox = getByRole('checkbox') as HTMLInputElement;

    expect(checkbox.indeterminate).toBe(true);
    expect(checkbox.hasAttribute('aria-checked')).toBe(false);
  });
});
