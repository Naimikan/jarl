import { useState } from 'react';
import { createPortal } from 'react-dom';
import { expect, fireEvent, fn, waitFor } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { Checkbox, type CheckboxProps, useCheckbox } from '@jarl-ui/react/checkbox';

import { expectSameLook } from './play';

// Only the props this demo needs. The full `CheckboxProps` carries <input>-specific props whose handlers
// are typed for HTMLInputElement and do not fit a <div>.
type NonNativeCheckboxProps = Pick<
  CheckboxProps,
  'children' | 'defaultChecked' | 'disabled' | 'focusable' | 'indeterminate' | 'invalid'
> & { onCheckedChange?: (checked: boolean) => void };

const NonNativeCheckbox = ({ children, ...props }: NonNativeCheckboxProps) => {
  const checkboxProps = useCheckbox({ nativeInput: false, ...props });

  return (
    <div {...checkboxProps} style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
      <span aria-hidden="true" className="jarl-checkbox" data-state={checkboxProps['data-state']} />
      {children}
    </div>
  );
};

const meta = {
  title: 'Components/Forms/Checkbox',
  component: Checkbox,
  parameters: {
    layout: 'centered',
  },
  args: {
    children: 'Checkbox label',
    onCheckedChange: fn(),
    disabled: false,
    focusable: undefined,
    indeterminate: false,
    invalid: false,
  },
} satisfies Meta<typeof Checkbox>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** The text flows around its links, next to the box, and each one works on its own. */
export const LabelWithLinks: Story = {
  render: (args) => (
    <div style={{ inlineSize: 288 }}>
      <Checkbox {...args}>
        I accept the <a href="#terms">terms of use</a> and the <a href="#privacy">privacy policy</a>{' '}
        of the store
      </Checkbox>
    </div>
  ),
  play: async ({ canvas }) => {
    const checkbox = canvas.getByRole('checkbox');
    const link = canvas.getByRole('link', { name: 'privacy policy' });

    // The label lays out its children as columns: a link of its own would be a block.
    await expect(link).toHaveStyle({ display: 'inline' });
    await expect(link.getBoundingClientRect().left).toBeGreaterThan(
      checkbox.getBoundingClientRect().right,
    );
  },
};

export const Checked: Story = {
  args: { defaultChecked: true },
};

export const Indeterminate: Story = {
  args: { indeterminate: true },
};

export const Invalid: Story = {
  args: { invalid: true },
};

export const InvalidChecked: Story = {
  args: { defaultChecked: true, invalid: true },
};

/** The theme adds the asterisk. */
export const Required: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 12, inlineSize: 260 }}>
      <Checkbox required>I accept the terms</Checkbox>
      <Checkbox invalid required>
        I have read how my data is used, and who can see it
      </Checkbox>
      <Checkbox disabled required>
        I am over 18
      </Checkbox>
    </div>
  ),
};

export const WithoutLabel: Story = {
  args: { children: undefined, 'aria-label': 'Checkbox without a visible label' },
};

export const LongLabel: Story = {
  args: {
    children:
      'I have read the terms of service and the privacy policy, and I accept both of them in full',
  },
  decorators: [(Story) => <div style={{ maxInlineSize: '20rem' }}>{Story()}</div>],
};

export const Disabled: Story = {
  args: { disabled: true },
};

export const DisabledFocusable: Story = {
  args: { disabled: true, focusable: true },
};

const IframeStory = ({ onCheckedChange }: Pick<CheckboxProps, 'onCheckedChange'>) => {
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
          <Checkbox indeterminate onCheckedChange={onCheckedChange}>
            All toppings
          </Checkbox>,
          body,
        )}
    </iframe>
  );
};

/** An iframe has its own `HTMLInputElement`: the mixed state and `onCheckedChange` still work. */
export const InIframe: Story = {
  render: ({ onCheckedChange }) => <IframeStory onCheckedChange={onCheckedChange} />,
  play: async ({ args, canvas }) => {
    const frame = canvas.getByTitle<HTMLIFrameElement>('Frame');
    const find = () => frame.contentDocument?.querySelector('input') as HTMLInputElement;

    await waitFor(() => expect(find()).toBeTruthy());
    await expect(find().indeterminate).toBe(true);
    await fireEvent.click(find());
    await expect(args.onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
    await expect(find().indeterminate).toBe(true);
  },
};

export const NonNative: Story = {
  render: ({ disabled, focusable, indeterminate, invalid, onCheckedChange }) => (
    <NonNativeCheckbox
      disabled={disabled}
      focusable={focusable}
      indeterminate={indeterminate}
      invalid={invalid}
      onCheckedChange={onCheckedChange}
    >
      Non-native checkbox
    </NonNativeCheckbox>
  ),
};

/** The theme sets `display`, which must not undo the `hidden` attribute. */
export const Hidden: Story = {
  render: (args) => (
    <>
      <Checkbox {...args} aria-label="Alone" hidden>
        {undefined}
      </Checkbox>
      <Checkbox {...args} hidden>
        Labelled
      </Checkbox>
    </>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText('Alone')).toHaveStyle({ display: 'none' });
    // The text too: a press on it would toggle a checkbox nobody sees.
    await expect(canvas.getByText('Labelled').closest('label')).toHaveStyle({ display: 'none' });
  },
};

/** The browser disables the controls of a disabled fieldset, and React does not see it. */
export const InDisabledFieldset: Story = {
  render: (args) => (
    <>
      <fieldset disabled>
        <Checkbox {...args} defaultChecked>
          Gift wrap
        </Checkbox>
      </fieldset>
      <Checkbox defaultChecked disabled>
        Disabled
      </Checkbox>
    </>
  ),
  play: async ({ canvas }) => {
    const checkbox = canvas.getByRole('checkbox', { name: 'Gift wrap' });
    const disabled = canvas.getByRole('checkbox', { name: 'Disabled' });

    await expectSameLook(checkbox, disabled);
    await expectSameLook(
      checkbox.closest('label') as HTMLElement,
      disabled.closest('label') as HTMLElement,
    );
  },
};
