import { type CSSProperties, useState } from 'react';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from '@jarl-ui/react/button';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@jarl-ui/react/dialog';
import {
  Switch,
  SwitchControl,
  type SwitchProps,
  SwitchThumb,
  useSwitch,
} from '@jarl-ui/react/switch';

import { expectSameLook, expectVisible, getPage } from './play';

// Only the props this demo needs. The full `SwitchProps` carries <input>-specific props whose handlers
// are typed for HTMLInputElement and do not fit a <div>.
type NonNativeSwitchProps = Pick<
  SwitchProps,
  'children' | 'defaultChecked' | 'disabled' | 'focusable' | 'invalid'
> & { onCheckedChange?: (checked: boolean) => void };

const NonNativeSwitch = ({ children, ...props }: NonNativeSwitchProps) => {
  const switchProps = useSwitch({ nativeInput: false, ...props });

  return (
    <div {...switchProps} style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
      <span
        aria-hidden="true"
        className="jarl-switch"
        data-disabled={switchProps['data-disabled']}
        data-invalid={switchProps['data-invalid']}
        data-state={switchProps['data-state']}
      />
      {children}
    </div>
  );
};

const Sun = () => (
  <svg
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeWidth="2.5"
    viewBox="0 0 24 24"
  >
    <circle cx="12" cy="12" r="4" />
    <path d="M3 12h1M12 3v1M20 12h1M12 20v1M5.6 5.6l.7.7M18.4 5.6l-.7.7M17.7 17.7l.7.7M6.3 17.7l-.7.7" />
  </svg>
);

const Moon = () => (
  <svg
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    strokeLinejoin="round"
    strokeWidth="2.5"
    viewBox="0 0 24 24"
  >
    <path d="M12 3a7.5 7.5 0 0 0 9 9a9 9 0 1 1-9-9z" />
  </svg>
);

type DarkModeProps = Omit<SwitchProps, 'checked' | 'children'>;

const DarkMode = ({ defaultChecked = false, onCheckedChange, ...props }: DarkModeProps) => {
  const [dark, setDark] = useState(defaultChecked);

  return (
    <SwitchControl>
      <Switch
        aria-label="Dark mode"
        {...props}
        checked={dark}
        onCheckedChange={(next, event) => {
          setDark(next);
          onCheckedChange?.(next, event);
        }}
      />
      <SwitchThumb>{dark ? <Moon /> : <Sun />}</SwitchThumb>
    </SwitchControl>
  );
};

const meta = {
  title: 'Components/Forms/Switch',
  component: Switch,
  parameters: {
    layout: 'centered',
  },
  args: {
    children: 'Switch label',
    onCheckedChange: fn(),
    disabled: false,
    focusable: undefined,
    invalid: false,
  },
} satisfies Meta<typeof Switch>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Checked: Story = {
  args: { defaultChecked: true },
};

export const Invalid: Story = {
  args: { invalid: true },
};

export const InvalidChecked: Story = {
  args: { defaultChecked: true, invalid: true },
};

export const WithoutLabel: Story = {
  args: { children: undefined, 'aria-label': 'Switch without a visible label' },
};

export const LongLabel: Story = {
  args: {
    children: 'Send me an email when someone replies to a conversation I take part in or follow',
  },
  decorators: [(Story) => <div style={{ maxInlineSize: '20rem' }}>{Story()}</div>],
};

export const Disabled: Story = {
  args: { disabled: true },
};

export const DisabledChecked: Story = {
  args: { defaultChecked: true, disabled: true },
};

export const DisabledFocusable: Story = {
  args: { disabled: true, focusable: true },
};

/** Any content goes in the thumb. */
export const ThumbContent: Story = {
  render: ({ children: _, ...args }) => <DarkMode {...args} />,
  play: async ({ args, canvas }) => {
    const darkMode = canvas.getByRole('switch', { name: 'Dark mode' });

    await userEvent.click(darkMode);
    await expect(darkMode).toBeChecked();
    await expect(args.onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
  },
};

/** The thumb of a `SwitchThumb` has the same place and size as the one the switch draws. */
export const ThumbContentStates: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(4, auto)' }}>
      {[false, true].flatMap((on) => [
        <DarkMode aria-label={`Dark mode ${on}`} defaultChecked={on} key={`${on}`} />,
        <DarkMode aria-label={`Invalid ${on}`} defaultChecked={on} invalid key={`${on}-invalid`} />,
        <DarkMode
          aria-label={`Disabled ${on}`}
          defaultChecked={on}
          disabled
          key={`${on}-disabled`}
        />,
        <SwitchControl key={`${on}-letter`}>
          <Switch aria-label={`Letter ${on}`} defaultChecked={on} />
          <SwitchThumb>A</SwitchThumb>
        </SwitchControl>,
      ])}
    </div>
  ),
};

/** The switch is centered on the first line of a text of the consumer's own label. */
export const ThumbContentWithLabel: Story = {
  render: () => (
    <label className="jarl-switch-label" style={{ maxInlineSize: '16rem' }}>
      <SwitchControl>
        <Switch defaultChecked />
        <SwitchThumb>A</SwitchThumb>
      </SwitchControl>
      <span>Check the spelling of what I write in every language</span>
    </label>
  ),
};

export const Large: Story = {
  render: ({ children: _, ...args }) => (
    <div style={{ '--jarl-switch-size': '1.75rem' } as CSSProperties}>
      <Switch {...args}>Without content</Switch> <DarkMode {...args} />
    </div>
  ),
};

/** The text on one side and the switch on the other, in a narrow container. */
export const SettingsRow: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gap: 12, inlineSize: 260 }}>
      <label className="jarl-switch-row">
        <span>Wi-Fi</span>
        <Switch {...args}>{undefined}</Switch>
      </label>
      <label className="jarl-switch-row">
        <span>Ask before joining a network that nobody in your house has used</span>
        <Switch {...args} defaultChecked>
          {undefined}
        </Switch>
      </label>
    </div>
  ),
  play: async ({ canvas }) => {
    const [first, second] = canvas.getAllByRole('switch') as [HTMLElement, HTMLElement];

    // A long text does not squeeze the switch.
    await expect(second.getBoundingClientRect().width).toBe(first.getBoundingClientRect().width);
    await expect(second.getBoundingClientRect().right).toBe(first.getBoundingClientRect().right);
  },
};

/** The theme adds the asterisk, in a row only when the text is in an element. */
export const Required: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 12, inlineSize: 260 }}>
      <Switch required>Share my location</Switch>
      <label className="jarl-switch-row">
        <span>Ask before joining a network that nobody in your house has used</span>
        <Switch required />
      </label>
    </div>
  ),
};

export const RightToLeft: Story = {
  render: () => (
    <div dir="rtl" lang="ar" style={{ display: 'grid', gap: 12 }}>
      <Switch>الوضع الليلي</Switch>
      <Switch defaultChecked>الإشعارات</Switch>
      <DarkMode aria-label="المظهر" defaultChecked />
    </div>
  ),
};

export const InDialog: Story = {
  render: (args) => (
    <Dialog>
      <DialogTrigger render={<Button>Settings</Button>} />
      <DialogContent>
        <DialogTitle>Settings</DialogTitle>
        <Switch {...args}>Notifications</Switch>
      </DialogContent>
    </Dialog>
  ),
  play: async ({ canvas, canvasElement }) => {
    const page = getPage(canvasElement);

    await userEvent.click(canvas.getByRole('button', { name: 'Settings' }));
    await expectVisible(await page.findByRole('dialog'));
    const notifications = page.getByRole('switch', { name: 'Notifications' });

    await userEvent.click(notifications);
    await expect(notifications).toBeChecked();
  },
};

export const NonNative: Story = {
  render: ({ disabled, focusable, invalid, onCheckedChange }) => (
    <NonNativeSwitch
      disabled={disabled}
      focusable={focusable}
      invalid={invalid}
      onCheckedChange={(checked) => onCheckedChange?.(checked, {} as never)}
    >
      Non-native switch
    </NonNativeSwitch>
  ),
};

/** The theme sets `display`, which must not undo the `hidden` attribute. */
export const Hidden: Story = {
  render: (args) => (
    <>
      <Switch {...args} aria-label="Alone" hidden>
        {undefined}
      </Switch>
      <Switch {...args} hidden>
        Labelled
      </Switch>
      <SwitchControl data-testid="control">
        <Switch aria-label="With a thumb" hidden />
        <SwitchThumb>A</SwitchThumb>
      </SwitchControl>
    </>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText('Alone')).toHaveStyle({ display: 'none' });
    // The text too: a press on it would change a switch nobody sees.
    await expect(canvas.getByText('Labelled').closest('label')).toHaveStyle({ display: 'none' });
    await expect(canvas.getByTestId('control')).toHaveStyle({ display: 'none' });
  },
};

/** The browser disables the controls of a disabled fieldset, and React does not see it. */
export const InDisabledFieldset: Story = {
  render: () => (
    <>
      <fieldset disabled>
        <Switch defaultChecked>Gift wrap</Switch>
        <SwitchControl>
          <Switch aria-label="With a thumb" />
          <SwitchThumb data-testid="in-fieldset">A</SwitchThumb>
        </SwitchControl>
      </fieldset>
      <Switch defaultChecked disabled>
        Disabled
      </Switch>
      <SwitchControl>
        <Switch aria-label="Disabled with a thumb" disabled />
        <SwitchThumb data-testid="disabled">A</SwitchThumb>
      </SwitchControl>
    </>
  ),
  play: async ({ canvas }) => {
    const inFieldset = canvas.getByRole('switch', { name: 'Gift wrap' });
    const disabled = canvas.getByRole('switch', { name: 'Disabled' });

    await expectSameLook(inFieldset, disabled);
    await expectSameLook(
      inFieldset.closest('label') as HTMLElement,
      disabled.closest('label') as HTMLElement,
    );
    await waitFor(() =>
      expect(canvas.getByTestId('in-fieldset')).toHaveStyle({
        backgroundColor: getComputedStyle(canvas.getByTestId('disabled')).backgroundColor,
      }),
    );
  },
};
