import { expect, fn } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from '@jarl-ui/react/button';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@jarl-ui/react/dialog';
import { Field, FieldDescription, FieldError, FieldLabel } from '@jarl-ui/react/field';
import { Input, InputGroup, InputGroupAddon } from '@jarl-ui/react/input';
import { NativeSelect } from '@jarl-ui/react/native-select';
import { Tooltip, TooltipContent, TooltipTrigger } from '@jarl-ui/react/tooltip';

import { expectVisible, getPage } from './play';

const LONG = 'The meeting room on the third floor, next to the kitchen and the stairs';

const rooms = (
  <>
    <option value="">Choose a room</option>
    <optgroup label="First floor">
      <option value="north">North</option>
      <option value="south">South</option>
    </optgroup>
    <optgroup label="Third floor">
      <option disabled value="attic">
        Attic
      </option>
      <option value="terrace">Terrace</option>
    </optgroup>
  </>
);

const meta = {
  title: 'Components/Forms/NativeSelect',
  component: NativeSelect,
  parameters: { layout: 'centered' },
  args: {
    'aria-label': 'Room',
    children: rooms,
    name: 'room',
    onValueChange: fn(),
    disabled: false,
    focusable: undefined,
    invalid: false,
    required: false,
  },
  decorators: [
    (Story) => (
      <div style={{ inlineSize: 288 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof NativeSelect<string>>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.selectOptions(canvas.getByRole('combobox'), 'terrace');
    await expect(args.onValueChange).toHaveBeenCalledWith('terrace', expect.anything());
  },
};

/** The first option asks to choose: it is gray until there is a value. */
export const Placeholder: Story = {
  args: { required: true },
};

export const Disabled: Story = {
  args: { defaultValue: 'north', disabled: true },
};

export const DisabledAndFocusable: Story = {
  args: { defaultValue: 'north', disabled: true, focusable: true },
};

export const DisabledWithTooltip: Story = {
  args: { defaultValue: 'north', disabled: true, focusable: true },
  render: (args) => (
    <Tooltip delay={0}>
      <TooltipTrigger render={<NativeSelect {...args} />} />
      <TooltipContent>The booking has started.</TooltipContent>
    </Tooltip>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.tab();
    await expect(canvas.getByRole('combobox')).toHaveFocus();
    await expectVisible(await getPage(canvasElement).findByRole('tooltip'));
  },
};

export const Invalid: Story = {
  args: { invalid: true, required: true },
  render: ({ 'aria-label': _, ...args }) => (
    <Field>
      <FieldLabel>Room</FieldLabel>
      <NativeSelect {...args} />
      <FieldDescription>The key is at the front desk.</FieldDescription>
      <FieldError>Choose a room.</FieldError>
    </Field>
  ),
};

export const LongOption: Story = {
  args: {
    children: (
      <>
        <option>{LONG}</option>
        <option>Terrace</option>
      </>
    ),
  },
  play: async ({ canvas }) => {
    const select = canvas.getByRole('combobox');

    await expect(select.offsetWidth).toBe(select.parentElement?.offsetWidth);
  },
};

const several = (
  <>
    <option value="mon">Monday</option>
    <option value="tue">Tuesday</option>
    <option value="wed">Wednesday</option>
    <option disabled value="thu">
      Thursday
    </option>
    <option value="fri">Friday</option>
    <option value="sat">Saturday</option>
  </>
);

export const Multiple: Story = {
  render: ({ disabled, focusable, invalid }) => (
    <Field>
      <FieldLabel>Days</FieldLabel>
      <NativeSelect
        defaultValue={['mon', 'wed']}
        disabled={disabled}
        focusable={focusable}
        invalid={invalid}
        multiple
        name="days"
      >
        {several}
      </NativeSelect>
      <FieldDescription>Hold Ctrl, or Command on a Mac, to choose several.</FieldDescription>
    </Field>
  ),
};

export const MultipleDisabled: Story = {
  ...Multiple,
  args: { disabled: true },
};

/** One option, from a list that is always open. */
export const Rows: Story = {
  args: { children: several, defaultValue: 'tue', size: 4 },
};

export const GroupWithAddons: Story = {
  render: ({ disabled, focusable, invalid }) => {
    const state = { disabled, focusable, invalid };

    return (
      <div style={{ display: 'grid', gap: 12 }}>
        <InputGroup>
          <InputGroupAddon>From</InputGroupAddon>
          <NativeSelect aria-label="Origin" {...state}>
            {rooms}
          </NativeSelect>
        </InputGroup>
        <InputGroup>
          <NativeSelect aria-label="Length" {...state}>
            <option>30</option>
            <option>60</option>
          </NativeSelect>
          <InputGroupAddon>minutes</InputGroupAddon>
        </InputGroup>
        <InputGroup>
          <NativeSelect aria-label="Order" {...state}>
            <option>Newest</option>
            <option>Oldest</option>
          </NativeSelect>
          <InputGroupAddon>
            <Button>Apply</Button>
          </InputGroupAddon>
        </InputGroup>
        <InputGroup>
          <InputGroupAddon>Days</InputGroupAddon>
          <NativeSelect aria-label="Days" defaultValue={['tue']} multiple {...state}>
            {several}
          </NativeSelect>
          <InputGroupAddon data-placement="bottom">Up to three</InputGroupAddon>
        </InputGroup>
      </div>
    );
  },
};

/** The same height, border and text, one below the other. */
export const NextToAnInput: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 12 }}>
      <Field>
        <FieldLabel>Name</FieldLabel>
        <Input defaultValue="Ada" />
      </Field>
      <Field>
        <FieldLabel>Room</FieldLabel>
        <NativeSelect defaultValue="north">{rooms}</NativeSelect>
      </Field>
    </div>
  ),
};

export const RightToLeft: Story = {
  decorators: [
    (Story) => (
      <div dir="rtl">
        <Story />
      </div>
    ),
  ],
};

export const InDialog: Story = {
  render: (args) => (
    <Dialog>
      <DialogTrigger render={<Button>Book</Button>} />
      <DialogContent>
        <DialogTitle>Book a room</DialogTitle>
        <NativeSelect {...args} />
      </DialogContent>
    </Dialog>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Book' }));
    await expect(await getPage(canvasElement).findByRole('combobox')).toHaveFocus();
  },
};
