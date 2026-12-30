import { useState } from 'react';
import { createPortal } from 'react-dom';
import { expect, fireEvent, fn, waitFor } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from '@jarl-ui/react/button';
import { Input, InputGroup, InputGroupAddon, useInput } from '@jarl-ui/react/input';

import { expectSameLook } from './play';

const meta = {
  title: 'Components/Forms/Input',
  component: Input,
  parameters: {
    layout: 'centered',
  },
  args: {
    'aria-label': 'Name',
    name: 'name',
    onValueChange: fn(),
    disabled: false,
    focusable: undefined,
    invalid: false,
    readOnly: false,
  },
} satisfies Meta<typeof Input>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** With no room at the side of the field, the buttons go to a row of their own. */
export const AddonWithLongButtons: Story = {
  render: (args) => (
    <div style={{ inlineSize: 288 }}>
      <InputGroup>
        <Input {...args} />
        <InputGroupAddon>
          <Button>Apply the coupon to the whole order</Button>
        </InputGroupAddon>
      </InputGroup>
      <InputGroup>
        <Input {...args} />
        <InputGroupAddon>
          <Button>Apply coupon</Button>
          <Button>Remove coupon</Button>
        </InputGroupAddon>
      </InputGroup>
    </div>
  ),
  play: async ({ canvas }) => {
    for (const button of canvas.getAllByRole('button')) {
      const group = button.closest('.jarl-input-group') as HTMLElement;

      await expect(button.getBoundingClientRect().right).toBeLessThan(
        group.getBoundingClientRect().right,
      );
      await expect(button.scrollWidth).toBeLessThanOrEqual(button.clientWidth);
    }
  },
};

export const WithLabel: Story = {
  args: { 'aria-label': undefined, id: 'story-email', type: 'email', autoComplete: 'email' },
  render: (args) => (
    <div style={{ display: 'grid', gap: 6 }}>
      <label htmlFor="story-email">Email</label>
      <Input {...args} />
    </div>
  ),
};

export const Placeholder: Story = {
  args: { placeholder: 'For example, Girona' },
};

export const Disabled: Story = {
  args: { defaultValue: 'Jarl', disabled: true },
};

export const DisabledAndFocusable: Story = {
  args: { defaultValue: 'WELCOME10', disabled: true, focusable: true },
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByLabelText('Name');

    await userEvent.click(input);
    await expect(input).toHaveFocus();
    await expect(getComputedStyle(input).caretColor).toBe('rgba(0, 0, 0, 0)');
  },
};

export const ReadOnly: Story = {
  args: { defaultValue: '4815162342', readOnly: true },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByLabelText('Name')).caretColor).not.toBe(
      'rgba(0, 0, 0, 0)',
    );
  },
};

export const Invalid: Story = {
  args: { 'aria-describedby': 'story-error', defaultValue: 'admin', invalid: true },
  render: (args) => (
    <div style={{ display: 'grid', gap: 6 }}>
      <Input {...args} />
      <p id="story-error">That username is taken.</p>
    </div>
  ),
};

export const GroupWithText: Story = {
  args: { 'aria-label': 'Price', 'aria-describedby': 'story-currency', inputMode: 'decimal' },
  render: (args) => (
    <InputGroup>
      <InputGroupAddon id="story-currency">€</InputGroupAddon>
      <Input {...args} />
    </InputGroup>
  ),
};

export const GroupWithButton: Story = {
  args: { 'aria-label': 'Coupon' },
  render: (args) => (
    <InputGroup>
      <Input {...args} />
      <InputGroupAddon>
        <Button type="button">Apply</Button>
      </InputGroupAddon>
    </InputGroup>
  ),
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Apply' });
    const group = button.closest('.jarl-input-group') as HTMLElement;

    await userEvent.tab();
    await userEvent.tab();
    await expect(button).toHaveFocus();

    // The group clips what goes past its padding box: the whole focus ring has to fit inside.
    const { outlineOffset, outlineStyle, outlineWidth } = getComputedStyle(button);
    const ring = Number.parseFloat(outlineWidth) + Number.parseFloat(outlineOffset);
    const inner = button.getBoundingClientRect();
    const outer = group.getBoundingClientRect();
    const border = group.clientLeft;

    await expect(outlineStyle).toBe('solid');
    await expect(outer.right - border - inner.right).toBeGreaterThanOrEqual(ring);
    await expect(inner.top - outer.top - border).toBeGreaterThanOrEqual(ring);
    await expect(outer.bottom - border - inner.bottom).toBeGreaterThanOrEqual(ring);
  },
};

const IframeStory = () => {
  const [body, setBody] = useState<HTMLElement | null>(null);

  return (
    <iframe
      onLoad={(event) => setBody(event.currentTarget.contentDocument?.body ?? null)}
      srcDoc='<!doctype html><html lang="en"><title>Frame</title><body></body></html>'
      style={{ boxSizing: 'border-box', maxInlineSize: '100%' }}
      title="Frame"
    >
      {body &&
        createPortal(
          <InputGroup>
            <InputGroupAddon>€</InputGroupAddon>
            <Input aria-label="Price" />
          </InputGroup>,
          body,
        )}
    </iframe>
  );
};

/** An iframe has its own `Element`: a press on the unit still focuses the field. */
export const GroupInIframe: Story = {
  render: () => <IframeStory />,
  play: async ({ canvas }) => {
    const frame = canvas.getByTitle<HTMLIFrameElement>('Frame');
    const find = (selector: string) => frame.contentDocument?.querySelector(selector);

    await waitFor(() => expect(find('.jarl-input-group-addon')).toBeTruthy());
    await fireEvent.mouseDown(find('.jarl-input-group-addon') as Element);
    await expect(frame.contentDocument?.activeElement).toBe(find('input'));
  },
};

export const GroupDisabled: Story = {
  args: { 'aria-label': 'Weight', defaultValue: '12', disabled: true },
  render: (args) => (
    <InputGroup>
      <Input {...args} />
      <InputGroupAddon>kg</InputGroupAddon>
    </InputGroup>
  ),
};

const OwnField = (props: { 'aria-label': string; invalid?: boolean; disabled?: boolean }) => {
  const inputProps = useInput<HTMLInputElement, typeof props>(props);

  return <input className="jarl-input" {...inputProps} />;
};

export const HookOnOwnElement: Story = {
  render: (args) => <OwnField aria-label="Title" disabled={args.disabled} invalid={args.invalid} />,
};

export const GroupWithRows: Story = {
  render: (args) => (
    <div style={{ inlineSize: 288 }}>
      <InputGroup>
        <InputGroupAddon data-placement="top" id="story-passport">
          As in your passport
        </InputGroupAddon>
        <InputGroupAddon>@</InputGroupAddon>
        <Input {...args} aria-describedby="story-passport story-count" />
        <InputGroupAddon data-placement="bottom">
          <span id="story-count">0 of 20 characters</span>
          <Button style={{ marginInlineStart: 'auto' }}>Check</Button>
        </InputGroupAddon>
      </InputGroup>
    </div>
  ),
  play: async ({ canvas }) => {
    const field = canvas.getByLabelText('Name').getBoundingClientRect();

    await expect(canvas.getByLabelText('Name')).toHaveAccessibleDescription(
      'As in your passport 0 of 20 characters',
    );

    await expect(
      canvas.getByText('As in your passport').getBoundingClientRect().bottom,
    ).toBeLessThanOrEqual(field.top);
    await expect(canvas.getByRole('button').getBoundingClientRect().top).toBeGreaterThanOrEqual(
      field.bottom,
    );
  },
};

/** The theme sets `display`, which must not undo the `hidden` attribute. */
export const GroupHidden: Story = {
  render: (args) => (
    <>
      <InputGroup data-testid="group" hidden>
        <Input aria-label="Hidden" />
      </InputGroup>
      <InputGroup>
        <Input {...args} />
        <InputGroupAddon hidden>€</InputGroupAddon>
      </InputGroup>
    </>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId('group')).toHaveStyle({ display: 'none' });
    await expect(canvas.getByText('€')).toHaveStyle({ display: 'none' });
    // The field keeps the padding it has without an addon.
    await expect(canvas.getByLabelText('Name')).toHaveStyle({ paddingInlineEnd: '12px' });
  },
};

/** The browser disables the controls of a disabled fieldset, and React does not see it. */
export const InDisabledFieldset: Story = {
  render: () => (
    <>
      <fieldset disabled>
        <Input aria-label="Alone" defaultValue="Jarl" />
        <InputGroup data-testid="group">
          <Input aria-label="Grouped" defaultValue="12" />
          <InputGroupAddon>€</InputGroupAddon>
        </InputGroup>
      </fieldset>
      <Input aria-label="Alone disabled" defaultValue="Jarl" disabled />
      <InputGroup data-testid="group-disabled">
        <Input aria-label="Grouped disabled" defaultValue="12" disabled />
        <InputGroupAddon>€</InputGroupAddon>
      </InputGroup>
    </>
  ),
  play: async ({ canvas }) => {
    const [addon, disabledAddon] = canvas.getAllByText('€');

    await expectSameLook(canvas.getByLabelText('Alone'), canvas.getByLabelText('Alone disabled'));
    await expectSameLook(
      canvas.getByLabelText('Grouped'),
      canvas.getByLabelText('Grouped disabled'),
    );
    await expectSameLook(canvas.getByTestId('group'), canvas.getByTestId('group-disabled'));
    await expectSameLook(addon as HTMLElement, disabledAddon as HTMLElement);
  },
};
