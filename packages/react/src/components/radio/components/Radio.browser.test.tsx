import { act, render } from '@testing-library/react';
import { type MouseEvent, type ReactNode, Suspense, use } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { describe, expect, inject, it, onTestFinished, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { centerOf, HAS_TOUCH, pressAt, settle, tapAt } from '@/__tests__/input.test-utils';
import { Field, FieldDescription, FieldLabel } from '@/components/field';
import { Input } from '@/components/input';

import { Radio } from './Radio';
import { RadioGroup } from './RadioGroup';
import type { RadioGroupProps } from '../types/Radio.types';

const Themed = ({ children }: { children: ReactNode }) => (
  <>
    <style>{`${Object.values(inject('themeStyles')).join('')}
      :root { --jarl-color-text-disabled: rgb(1, 2, 3); --jarl-color-focus: rgb(4, 5, 6); }`}</style>
    {children}
  </>
);

const Plans = ({ children, ...props }: RadioGroupProps) => (
  <RadioGroup aria-label="Plan" {...props}>
    <Radio value="free">Free</Radio>
    <Radio value="pro">Pro</Radio>
    {children}
    <Radio value="team">Team</Radio>
  </RadioGroup>
);

/** An option with a field of its own. */
const OtherPlan = ({ inner, group }: { inner?: object; group?: object }) => (
  <Field>
    <FieldLabel>Plan</FieldLabel>
    <RadioGroup {...group}>
      <Radio value="other">Other</Radio>
      <Field>
        <FieldLabel>Which one</FieldLabel>
        <Input {...inner} />
      </Field>
    </RadioGroup>
  </Field>
);

const LateRadio = ({ until }: { until?: Promise<void> | undefined }) => {
  if (until) {
    use(until);
  }

  return <Radio value="pro">Pro</Radio>;
};

const radio = (name: string) =>
  page.getByRole('radio', { name, exact: true }).element() as HTMLInputElement;
const labelOf = (name: string) => radio(name).closest('label') as HTMLElement;
const hasRing = (name: string) => getComputedStyle(labelOf(name)).outlineStyle === 'solid';

describe('Radio in a browser', () => {
  it('is one stop for Tab, and the arrow keys choose', async () => {
    const onValueChange = vi.fn();
    render(
      <>
        <Plans onValueChange={onValueChange} />
        <button type="button">After</button>
      </>,
    );
    await userEvent.tab();
    expect(radio('Free')).toHaveFocus();
    expect(radio('Free')).not.toBeChecked();

    await userEvent.keyboard('[Space]');
    await userEvent.keyboard('{ArrowDown}{ArrowRight}{ArrowUp}');
    expect(radio('Pro')).toHaveFocus();
    expect(radio('Pro')).toBeChecked();
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([
      'free',
      'pro',
      'team',
      'pro',
    ]);

    await userEvent.tab();
    expect(page.getByRole('button').element()).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(radio('Pro')).toHaveFocus();
  });

  it('skips a disabled radio, and goes through a focusable one without choosing it', async () => {
    const onValueChange = vi.fn();
    render(
      <Plans defaultValue="free" onValueChange={onValueChange}>
        <Radio disabled value="old">
          Old
        </Radio>
        <Radio disabled focusable value="soon">
          Soon
        </Radio>
      </Plans>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    expect(radio('Soon')).toHaveFocus();
    expect(radio('Soon')).not.toBeChecked();
    expect(radio('Pro')).toBeChecked();

    await userEvent.keyboard('{ArrowDown}');
    expect(radio('Team')).toBeChecked();
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(['pro', 'team']);
  });

  it('shows the ring after an arrow key, and not after a press', async () => {
    render(
      <Themed>
        <Plans defaultValue="free">
          <Radio disabled focusable value="soon">
            Soon
          </Radio>
        </Plans>
      </Themed>,
    );
    await userEvent.tab();
    expect(hasRing('Free')).toBe(true);

    for (const name of ['Pro', 'Soon', 'Team']) {
      await userEvent.keyboard('{ArrowDown}');
      expect(radio(name)).toHaveFocus();
      expect(hasRing(name)).toBe(true);
    }

    expect(hasRing('Pro')).toBe(false);
    await pressAt(centerOf(radio('Pro')));
    expect(radio('Pro')).toBeChecked();
    expect(['Free', 'Pro', 'Soon', 'Team'].filter(hasRing)).toEqual([]);

    await pressAt(centerOf(page.getByText('Free').element()));
    expect(radio('Free')).toBeChecked();
    expect(hasRing('Free')).toBe(false);
  });

  it('chooses with a press on its text and on the edge of its target', async () => {
    const onValueChange = vi.fn();
    render(
      <Themed>
        <Plans onValueChange={onValueChange} />
      </Themed>,
    );
    await pressAt(centerOf(page.getByText('Team').element()));

    const { bottom, left } = radio('Pro').getBoundingClientRect();
    await pressAt({ x: left + 1, y: bottom + 2 });
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(['team', 'pro']);
  });

  it.runIf(HAS_TOUCH)('chooses once with a tap', async () => {
    const onValueChange = vi.fn();
    render(<Plans onValueChange={onValueChange} />);

    await tapAt(centerOf(page.getByText('Pro').element()));
    await vi.waitFor(() => expect(radio('Pro')).toBeChecked());
    await settle();
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('does not change when the click is cancelled', async () => {
    const onValueChange = vi.fn();
    render(
      <Plans defaultValue="free" onValueChange={onValueChange}>
        <Radio onClick={(event: MouseEvent) => event.preventDefault()} value="old">
          Old
        </Radio>
      </Plans>,
    );
    await pressAt(centerOf(radio('Old')));
    await pressAt(centerOf(radio('Old')));
    expect(radio('Free')).toBeChecked();
    expect(onValueChange).not.toHaveBeenCalled();

    for (const name of ['Pro', 'Free']) {
      await pressAt(centerOf(radio(name)));
      expect(radio(name)).toBeChecked();
    }

    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(['pro', 'free']);
  });

  it('says nothing when the chosen one is reached again after one that cannot be chosen', async () => {
    const onValueChange = vi.fn();
    render(
      <RadioGroup aria-label="Plan" defaultValue="free" onValueChange={onValueChange}>
        <Radio value="free">Free</Radio>
        <Radio disabled focusable value="soon">
          Soon
        </Radio>
        <Radio value="team">Team</Radio>
      </RadioGroup>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}');
    expect(radio('Soon')).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    expect(radio('Free')).toHaveFocus();
    expect(radio('Free')).toBeChecked();

    await pressAt(centerOf(page.getByText('Soon').element()));
    await pressAt(centerOf(page.getByText('Free').element()));
    expect(onValueChange).not.toHaveBeenCalled();

    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(['team']);
  });

  it('does nothing while the group is disabled, also on a focusable radio', async () => {
    const onValueChange = vi.fn();
    render(
      <form>
        <Plans defaultValue="free" disabled name="plan" onValueChange={onValueChange}>
          <Radio focusable value="old">
            Old
          </Radio>
        </Plans>
        <button type="button">After</button>
      </form>,
    );
    await pressAt(centerOf(page.getByText('Old').element()));
    await userEvent.tab();

    expect(page.getByRole('button').element()).toHaveFocus();
    expect(radio('Free')).toBeChecked();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(new FormData(document.querySelector('form') ?? undefined).has('plan')).toBe(false);
  });

  it('has to be chosen when it is required, except the ones that nobody can choose', async () => {
    render(
      <form>
        <Plans required>
          <Radio disabled focusable value="soon">
            Soon
          </Radio>
        </Plans>
      </form>,
    );
    const form = document.querySelector('form') as HTMLFormElement;

    expect(form.checkValidity()).toBe(false);
    await pressAt(centerOf(radio('Pro')));
    expect(form.checkValidity()).toBe(true);
  });

  it('looks chosen only when it is, also in a group with none', () => {
    render(
      <Themed>
        <Plans />
        <RadioGroup aria-label="Size" defaultValue="s">
          <Radio value="s">Small</Radio>
          <Radio value="l">Large</Radio>
        </RadioGroup>
      </Themed>,
    );
    const dots = ['Free', 'Pro', 'Team', 'Small', 'Large'].filter(
      (name) => getComputedStyle(radio(name), '::before').opacity === '1',
    );

    expect(dots).toEqual(['Small']);
  });

  it('keeps the state of a field in an option out of the label of the group', () => {
    // The width, and not the content of the asterisk: WebKit reports it also where it shows none.
    const look = () =>
      ['Plan', 'Which one'].map((text) => {
        const label = page.getByText(text, { exact: true }).element();

        return { color: getComputedStyle(label).color, width: label.getBoundingClientRect().width };
      }) as [{ color: string; width: number }, { color: string; width: number }];

    const { rerender } = render(<Themed>{<OtherPlan />}</Themed>);
    const [outer, inner] = look();

    rerender(<Themed>{<OtherPlan inner={{ required: true }} />}</Themed>);
    expect(look()[0]).toEqual(outer);
    expect(look()[1].width).toBeGreaterThan(inner.width);

    rerender(<Themed>{<OtherPlan group={{ required: true }} />}</Themed>);
    expect(look()[0].width).toBeGreaterThan(outer.width);
    expect(look()[1]).toEqual(inner);

    rerender(<Themed>{<OtherPlan inner={{ disabled: true }} />}</Themed>);
    expect(look()[0]).toEqual(outer);
    expect(look()[1].color).not.toBe(inner.color);
  });

  it('puts the asterisk on the question of a required group, and not on each option', () => {
    const example = (required: boolean) => (
      <Themed>
        <Field>
          <FieldLabel>Plan</FieldLabel>
          <RadioGroup required={required}>
            <Field>
              <FieldLabel>Free</FieldLabel>
              <Radio value="free" />
            </Field>
          </RadioGroup>
        </Field>
      </Themed>
    );
    const widthOf = (text: string) =>
      page.getByText(text, { exact: true }).element().getBoundingClientRect().width;
    const { rerender } = render(example(false));
    const [plan, free] = [widthOf('Plan'), widthOf('Free')];

    rerender(example(true));
    expect(widthOf('Plan')).toBeGreaterThan(plan);
    expect(widthOf('Free')).toBe(free);
  });

  it('hydrates with its value, also when the radios arrive later', async () => {
    const container = document.createElement('div');
    document.body.append(container);
    onTestFinished(() => container.remove());

    let finish = () => {};
    const loading = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const app = (until?: Promise<void>) => (
      <Field>
        <FieldLabel>Plan</FieldLabel>
        <RadioGroup defaultValue="pro">
          <Radio value="free">Free</Radio>
          <Suspense>
            <LateRadio until={until} />
          </Suspense>
        </RadioGroup>
        <FieldDescription>You can change it.</FieldDescription>
      </Field>
    );
    container.innerHTML = renderToString(app());
    expect(radio('Pro')).toBeChecked();

    // A mismatch is a console error, which fails the test.
    const root = await act(async () => hydrateRoot(container, app(loading)));
    await act(async () => finish());

    for (const name of ['Free', 'Pro']) {
      await expect
        .element(page.getByRole('radio', { name, exact: true }))
        .toHaveAccessibleDescription('You can change it.');
    }

    expect(radio('Pro')).toBeChecked();
    act(() => root.unmount());
  });
});
