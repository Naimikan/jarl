import { expect, fn, userEvent } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { Dialog, DialogContent, DialogTitle } from '@jarl-ui/react/dialog';
import { Field, FieldDescription, FieldError, FieldLabel } from '@jarl-ui/react/field';
import { Input } from '@jarl-ui/react/input';
import { Radio, RadioGroup } from '@jarl-ui/react/radio';

import { expectSameLook, expectVisible, getPage } from './play';

interface ExampleProps {
  defaultValue?: string;
  disabled?: boolean;
  error?: string;
  onValueChange?: (value: string) => void;
  required?: boolean;
}

const Example = ({ error = '', ...group }: ExampleProps) => (
  <Field>
    <FieldLabel>Seat</FieldLabel>
    <RadioGroup invalid={error !== ''} name="seat" {...group}>
      <Radio value="window">Window</Radio>
      <Radio value="aisle">Aisle</Radio>
      <Radio value="any">Any</Radio>
    </RadioGroup>
    <FieldDescription>You can change it until the day before.</FieldDescription>
    <FieldError>{error}</FieldError>
  </Field>
);

const meta = {
  title: 'Components/Forms/Radio',
  component: Example,
  parameters: { layout: 'centered' },
  args: { disabled: false, error: '', onValueChange: fn(), required: false },
} satisfies Meta<typeof Example>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { defaultValue: 'window' } };

export const NoneChosen: Story = {
  play: async ({ canvas }) => {
    for (const radio of canvas.getAllByRole('radio')) {
      await expect(getComputedStyle(radio, '::before').opacity).toBe('0');
    }
  },
};

export const RequiredWithError: Story = {
  args: { error: 'Choose a seat.', required: true },
};

export const InvalidChosen: Story = {
  args: { defaultValue: 'aisle', error: 'There are no aisle seats left.' },
};

export const Keyboard: Story = {
  args: { defaultValue: 'window' },
  play: async ({ args, canvas }) => {
    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}');
    await expect(canvas.getByRole('radio', { name: 'Aisle' })).toBeChecked();
    await expect(args.onValueChange).toHaveBeenCalledWith('aisle', expect.anything());
  },
};

/** The browser disables the radios of a disabled group: they look as the ones disabled one by one. */
export const DisabledGroup: Story = {
  render: () => (
    <>
      <RadioGroup aria-label="Seat" defaultValue="window" disabled>
        <Radio value="window">Window</Radio>
      </RadioGroup>
      <RadioGroup aria-label="Meal" defaultValue="rice">
        <Radio disabled value="rice">
          Rice
        </Radio>
      </RadioGroup>
    </>
  ),
  play: async ({ canvas }) => {
    const inGroup = canvas.getByRole('radio', { name: 'Window' });
    const alone = canvas.getByRole('radio', { name: 'Rice' });

    await expectSameLook(inGroup, alone);
    await expectSameLook(
      inGroup.closest('label') as HTMLElement,
      alone.closest('label') as HTMLElement,
    );
  },
};

export const DisabledOptions: Story = {
  render: () => (
    <RadioGroup aria-label="Time" defaultValue="9">
      <Radio value="9">9:00</Radio>
      <Radio disabled value="10">
        10:00
      </Radio>
      <Radio disabled focusable value="11">
        11:00 (full)
      </Radio>
    </RadioGroup>
  ),
};

export const LongText: Story = {
  render: () => (
    <div style={{ inlineSize: 200 }}>
      <Field>
        <FieldLabel>How do you want to receive the documents of the contract</FieldLabel>
        <RadioGroup name="documents" required>
          <Radio value="mail">
            By registered mail, to the address of the legal representative of the company
          </Radio>
          <Radio value="long">Donaudampfschifffahrtsgesellschaftskapitän</Radio>
        </RadioGroup>
      </Field>
    </div>
  ),
  play: async ({ canvas }) => {
    const group = canvas.getByRole('radiogroup');

    await expect(group.scrollWidth).toBeLessThanOrEqual(200);
  },
};

export const WithoutLabels: Story = {
  render: () => (
    <RadioGroup aria-label="Rating" defaultValue="2" style={{ flexDirection: 'row', gap: 16 }}>
      <Radio aria-label="1 star" value="1" />
      <Radio aria-label="2 stars" value="2" />
      <Radio aria-label="3 stars" value="3" />
    </RadioGroup>
  ),
};

export const WithLegend: Story = {
  render: () => (
    <RadioGroup defaultValue="light">
      <legend>Theme</legend>
      <Radio value="light">Light</Radio>
      <Radio value="dark">Dark</Radio>
    </RadioGroup>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radiogroup')).toHaveAccessibleName('Theme');
  },
};

/** An option with its own help, and another one with a text field. */
export const NestedFields: Story = {
  render: () => (
    <Field>
      <FieldLabel>Source</FieldLabel>
      <RadioGroup defaultValue="other" name="source">
        <Field>
          <Radio value="search">A search</Radio>
          <FieldDescription>In any search engine.</FieldDescription>
        </Field>
        <Radio value="other">Other</Radio>
        <Field>
          <FieldLabel>Where</FieldLabel>
          <Input required />
        </Field>
      </RadioGroup>
      <FieldError />
    </Field>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radiogroup')).toHaveAccessibleName('Source');
    await expect(canvas.getByRole('textbox')).toHaveAccessibleName('Where');
  },
};

export const InDialog: Story = {
  render: (args) => (
    <Dialog defaultOpen>
      <DialogContent>
        <DialogTitle>Your booking</DialogTitle>
        <Example {...args} defaultValue="aisle" />
      </DialogContent>
    </Dialog>
  ),
  play: async ({ canvasElement }) => {
    await expectVisible(await getPage(canvasElement).findByRole('dialog'));
  },
};

/** The theme sets `display`, which must not undo the `hidden` attribute. */
export const Hidden: Story = {
  render: () => (
    <>
      <RadioGroup aria-label="Seat">
        <Radio hidden value="window">
          Window
        </Radio>
        <Radio value="aisle">Aisle</Radio>
      </RadioGroup>
      <RadioGroup aria-label="Meal" data-testid="group" hidden />
    </>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Window').closest('label')).toHaveStyle({ display: 'none' });
    await expect(canvas.getByTestId('group')).toHaveStyle({ display: 'none' });
  },
};
