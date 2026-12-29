import { type CSSProperties, useState } from 'react';
import { expect, fn } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from '@jarl-ui/react/button';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@jarl-ui/react/dialog';
import { Field, FieldDescription, FieldError, FieldLabel } from '@jarl-ui/react/field';
import { InputGroup, InputGroupAddon } from '@jarl-ui/react/input';
import { Textarea } from '@jarl-ui/react/textarea';

import { getPage } from './play';

const LONG_WORD = 'https://example.com/settings/notifications/weekly-digest-of-everything-new';
const LINES = 'One\nTwo\nThree\nFour\nFive\nSix\nSeven\nEight';

// The args of a story take no `data-*` written in them.
const GROWING = { 'data-autogrow': true };

const meta = {
  title: 'Components/Forms/Textarea',
  component: Textarea,
  parameters: { layout: 'centered' },
  args: {
    'aria-label': 'Message',
    name: 'message',
    rows: 3,
    onValueChange: fn(),
    disabled: false,
    focusable: undefined,
    invalid: false,
    readOnly: false,
  },
  decorators: [
    (Story) => (
      <div style={{ inlineSize: 288 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Textarea>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Placeholder: Story = {
  args: { placeholder: 'What happened?' },
};

/** Type in it: it grows and shrinks with the text. */
export const Autogrow: Story = {
  args: { ...GROWING, rows: 2 },
  play: async ({ canvas, userEvent }) => {
    const textarea = canvas.getByRole('textbox');
    const empty = textarea.offsetHeight;

    await userEvent.type(textarea, LINES);
    await expect(textarea.offsetHeight).toBeGreaterThan(empty);
    await expect(textarea.scrollHeight).toBeLessThanOrEqual(textarea.clientHeight);
  },
};

export const AutogrowAtItsLimit: Story = {
  args: {
    ...GROWING,
    defaultValue: LINES,
    style: { '--jarl-textarea-max-rows': 4 } as CSSProperties,
  },
};

export const LongWord: Story = {
  args: { ...GROWING, defaultValue: LONG_WORD },
  play: async ({ canvas }) => {
    const textarea = canvas.getByRole('textbox');

    await expect(textarea.scrollWidth).toBeLessThanOrEqual(textarea.clientWidth);
  },
};

export const Disabled: Story = {
  args: { defaultValue: 'It cannot be edited.', disabled: true },
};

export const DisabledAndFocusable: Story = {
  args: { defaultValue: 'It can be read.', disabled: true, focusable: true },
};

export const ReadOnly: Story = {
  args: { defaultValue: 'It can be copied.', readOnly: true },
};

export const Invalid: Story = {
  args: { 'aria-describedby': 'story-textarea-error', invalid: true },
  render: (args) => (
    <>
      <Textarea {...args} />
      <p id="story-textarea-error">Write a message.</p>
    </>
  ),
};

/** A text goes on the first line and a button on the last one. */
export const GroupWithAddons: Story = {
  args: { ...GROWING, defaultValue: 'One\nTwo\nThree' },
  render: (args) => (
    <div style={{ display: 'grid', gap: 12 }}>
      {[undefined, 'start', 'center', 'end'].map((align) => (
        <InputGroup key={align ?? 'default'}>
          <InputGroupAddon data-align={align}>@</InputGroupAddon>
          <Textarea {...args} aria-label={`Message, ${align ?? 'default'}`} />
          <InputGroupAddon data-align={align}>
            <Button>Send</Button>
          </InputGroupAddon>
        </InputGroup>
      ))}
    </div>
  ),
};

const Counter = () => {
  const [value, setValue] = useState('');
  const over = value.length > 20;

  return (
    <Field>
      <FieldLabel>Reply</FieldLabel>
      <InputGroup>
        <Textarea data-autogrow invalid={over} onValueChange={setValue} required value={value} />
        <InputGroupAddon data-placement="bottom">
          <FieldDescription>{value.length} of 20 characters</FieldDescription>
          <Button style={{ marginInlineStart: 'auto' }}>Send</Button>
        </InputGroupAddon>
      </InputGroup>
      <FieldError>{over && 'Use 20 characters or fewer.'}</FieldError>
    </Field>
  );
};

export const CounterInsideTheGroup: Story = {
  render: () => <Counter />,
  play: async ({ canvas, userEvent }) => {
    const textarea = canvas.getByRole('textbox', { name: 'Reply' });

    await expect(textarea).toHaveAccessibleDescription(/^0 of 20 characters/);
    await userEvent.type(textarea, 'More than twenty characters');
    await expect(textarea).toBeInvalid();
    await expect(textarea).toHaveAccessibleDescription(/27 of 20 characters/);
  },
};

/** It was not in the layout until the dialog opened. */
export const InDialog: Story = {
  render: (args) => (
    <Dialog>
      <DialogTrigger render={<Button>Reply</Button>} />
      <DialogContent>
        <DialogTitle>Reply</DialogTitle>
        <Textarea {...args} data-autogrow defaultValue={LINES} />
      </DialogContent>
    </Dialog>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Reply' }));

    const textarea = await getPage(canvasElement).findByRole('textbox');

    await expect(textarea.clientHeight).toBeGreaterThan(0);
    await expect(textarea.scrollHeight).toBeLessThanOrEqual(textarea.clientHeight);
  },
};
