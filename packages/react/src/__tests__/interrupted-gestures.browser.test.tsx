import { render } from '@testing-library/react';
import { type ComponentPropsWithRef, type ReactNode, useState } from 'react';
import { createPortal } from 'react-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { centerOf, settle } from '@/__tests__/input.test-utils';
import { Button, useButton } from '@/components/button';
import { Checkbox, useCheckbox } from '@/components/checkbox';
import { Dialog, DialogClose, DialogContent, DialogTrigger } from '@/components/dialog';
import { InputGroup } from '@/components/input';
import { InputNumber, InputNumberIncrement } from '@/components/input-number';
import { NativeSelect } from '@/components/native-select';
import { Radio } from '@/components/radio';
import { Switch, useSwitch } from '@/components/switch';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/tooltip';

// A press, a hover or a text that starts in one state of the component and ends in another.

interface State {
  disabled?: boolean;
  focusable?: boolean;
  readOnly?: boolean;
}

const target = () => page.getByTestId('target').element() as HTMLElement;
const elsewhere = () => page.getByRole('button', { name: 'Elsewhere' }).element() as HTMLElement;
const moveTo = (element: Element) => userEvent.pointer({ coords: centerOf(element) });

const Page = ({ children }: { children: ReactNode }) => (
  <div style={{ padding: 100 }}>
    {children}
    <button style={{ display: 'block', marginTop: 100 }} type="button">
      Elsewhere
    </button>
  </div>
);

// The mouse stays where the last test left it.
beforeEach(() => userEvent.pointer({ coords: { x: 1, y: 1 } }));

type Pressable = State & { onPress: () => void };

const DivButton = ({ onPress, ...state }: Pressable) => (
  <div data-testid="target" {...useButton({ ...state, nativeButton: false, onClick: onPress })}>
    Save
  </div>
);

const DivCheckbox = ({ onPress, ...state }: Pressable) => (
  <div
    data-testid="target"
    {...useCheckbox<HTMLDivElement, object>({
      ...state,
      nativeInput: false,
      onCheckedChange: onPress,
    })}
  >
    Accept
  </div>
);

const DivSwitch = ({ onPress, ...state }: Pressable) => (
  <div
    data-testid="target"
    {...useSwitch<HTMLDivElement, object>({
      ...state,
      nativeInput: false,
      onCheckedChange: onPress,
    })}
  >
    Wi-Fi
  </div>
);

const RenderedDivButton = (props: ComponentPropsWithRef<'button'>) => (
  <div data-testid="target" {...(useButton({ ...props, nativeButton: false }) as object)} />
);

const PRESSABLES: Record<string, (props: Pressable) => ReactNode> = {
  Button: ({ onPress, ...state }) => (
    <Button data-testid="target" {...state} onClick={onPress}>
      Save
    </Button>
  ),
  Checkbox: ({ onPress, ...state }) => (
    <Checkbox aria-label="Accept" data-testid="target" {...state} onCheckedChange={onPress} />
  ),
  Radio: ({ onPress, ...state }) => (
    <Radio
      aria-label="Free"
      data-testid="target"
      value="free"
      {...state}
      onCheckedChange={onPress}
    />
  ),
  Switch: ({ onPress, ...state }) => (
    <Switch aria-label="Wi-Fi" data-testid="target" {...state} onCheckedChange={onPress} />
  ),
  'useButton, non-native': (props) => <DivButton {...props} />,
  'useCheckbox, non-native': (props) => <DivCheckbox {...props} />,
  'useSwitch, non-native': (props) => <DivSwitch {...props} />,
  'DialogTrigger, non-native': ({ onPress, ...state }) => (
    <Dialog onOpenChange={onPress} open={false}>
      <DialogTrigger
        data-testid="target"
        {...state}
        nativeButton={false}
        render={<div>Open</div>}
      />
    </Dialog>
  ),
  'DialogClose, non-native': ({ onPress, ...state }) => (
    <Dialog closeOnOutsidePress={false} modal={false} onOpenChange={onPress} open>
      <DialogContent aria-label="Settings">
        <DialogClose
          data-testid="target"
          {...state}
          nativeButton={false}
          render={<div>Close</div>}
        />
      </DialogContent>
    </Dialog>
  ),
  'DialogTrigger with a non-native button in render': ({ onPress, ...state }) => (
    <Dialog onOpenChange={onPress} open={false}>
      <DialogTrigger
        {...state}
        nativeButton={false}
        render={(props) => <RenderedDivButton {...props} />}
      >
        Open
      </DialogTrigger>
    </Dialog>
  ),
};

describe.each(Object.entries(PRESSABLES))(
  'A press on %s that is disabled before it ends',
  (_, pressable) => {
    describe.each<[string, State]>([
      ['disabled', { disabled: true }],
      ['disabled and focusable', { disabled: true, focusable: true }],
    ])('%s', (__, state) => {
      it.each(['Space', 'the mouse'])(
        'does nothing and leaves no trace, with %s',
        async (device) => {
          const onPress = vi.fn();
          const { rerender } = render(<Page>{pressable({ onPress })}</Page>);
          const element = target();
          const coords = centerOf(element);
          element.focus();

          await (device === 'Space'
            ? userEvent.keyboard('[Space>]')
            : userEvent.pointer({ coords, keys: '[MouseLeft>]' }));
          rerender(<Page>{pressable({ onPress, ...state })}</Page>);
          await settle();
          await (device === 'Space'
            ? userEvent.keyboard('[/Space]')
            : userEvent.pointer({ coords, keys: '[/MouseLeft]' }));
          await settle();

          expect(onPress).not.toHaveBeenCalled();
          expect(element).not.toHaveAttribute('data-active');

          rerender(<Page>{pressable({ onPress })}</Page>);
          await settle();

          expect(onPress).not.toHaveBeenCalled();
          expect(element).not.toHaveAttribute('data-active');

          // Nor does a press that started on another element. On a native control it is up to the browser:
          // Firefox and WebKit click it.
          if (element.localName === 'div') {
            elsewhere().focus();
            await userEvent.keyboard('[Space>]');
            element.focus();
            await userEvent.keyboard('[/Space]');
            await settle();
            expect(onPress).not.toHaveBeenCalled();
          }

          // The next press is a whole one.
          element.focus();
          await userEvent.keyboard('[Space]');
          await vi.waitFor(() => expect(onPress).toHaveBeenCalledTimes(1));
        },
      );
    });
  },
);

describe('A stepper button that is held', () => {
  const stop = (event: { stopPropagation: () => void }) => event.stopPropagation();

  it.each<[string, (button: ReactNode) => ReactNode, object]>([
    ['the part', (group) => group, { onPointerUp: stop }],
    ['an ancestor', (group) => <div onPointerUp={stop}>{group}</div>, {}],
  ])('ends its hold on the release when %s stops the event', async (_, wrap, props) => {
    const onValueChange = vi.fn();
    render(
      <Page>
        {wrap(
          <InputGroup>
            <InputNumber aria-label="Quantity" defaultValue={0} onValueChange={onValueChange} />
            <InputNumberIncrement data-testid="target" {...props} />
          </InputGroup>,
        )}
      </Page>,
    );
    const coords = centerOf(target());

    await userEvent.pointer({ coords, keys: '[MouseLeft>]' });
    await vi.waitFor(() => expect(onValueChange.mock.calls.length).toBeGreaterThan(2));
    await userEvent.pointer({ coords, keys: '[/MouseLeft]' });

    const { length } = onValueChange.mock.calls;
    await settle();
    await settle();

    expect(onValueChange).toHaveBeenCalledTimes(length);
  });

  it('ends its hold on the release in an iframe it is rendered in from outside', async () => {
    const onValueChange = vi.fn();
    render(
      <InFrame>
        <InputGroup>
          <InputNumber aria-label="Quantity" defaultValue={0} onValueChange={onValueChange} />
          <InputNumberIncrement />
        </InputGroup>
      </InFrame>,
    );
    const frame = page.getByTitle('Frame').element() as HTMLIFrameElement;
    const find = () => frame.contentDocument?.querySelector('.jarl-input-number-increment');
    await vi.waitFor(() => expect(find()).toBeTruthy());

    const inner = centerOf(find() as Element);
    const outer = frame.getBoundingClientRect();
    const coords = {
      x: outer.left + frame.clientLeft + inner.x,
      y: outer.top + frame.clientTop + inner.y,
    };

    await userEvent.pointer({ coords, keys: '[MouseLeft>]' });
    await vi.waitFor(() => expect(onValueChange.mock.calls.length).toBeGreaterThan(2));
    await userEvent.pointer({ coords, keys: '[/MouseLeft]' });

    const { length } = onValueChange.mock.calls;
    await settle();
    await settle();

    expect(onValueChange).toHaveBeenCalledTimes(length);
  });
});

const InFrame = ({ children }: { children: ReactNode }) => {
  const [body, setBody] = useState<HTMLElement | null>(null);

  return (
    <>
      <iframe ref={(frame) => setBody(frame?.contentDocument?.body ?? null)} title="Frame" />
      {body && createPortal(children, body)}
    </>
  );
};

const DisabledTooltip = ({ controlled, disabled }: { controlled: boolean; disabled: boolean }) => {
  const [open, setOpen] = useState(false);

  return (
    <Page>
      <Tooltip
        delay={0}
        disabled={disabled}
        {...(controlled ? { onOpenChange: setOpen, open } : {})}
      >
        <TooltipTrigger data-testid="target">Archive</TooltipTrigger>
        <TooltipContent>For 30 days</TooltipContent>
      </Tooltip>
    </Page>
  );
};

describe('A tooltip that is disabled while it is open', () => {
  const isShown = () => page.getByText('For 30 days').element().matches(':popover-open');

  describe.each([
    ['uncontrolled', false],
    ['controlled', true],
  ])('%s', (_, controlled) => {
    it.each(['before', 'after'])(
      'stays closed when it is enabled again, if it was disabled %s the pointer left',
      async (moment) => {
        const { rerender } = render(<DisabledTooltip controlled={controlled} disabled={false} />);
        await moveTo(target());
        await vi.waitFor(() => expect(isShown()).toBe(true));

        // The pointer leaves, and the tooltip waits a moment for it to come back.
        if (moment === 'after') {
          await moveTo(elsewhere());
        }

        rerender(<DisabledTooltip controlled={controlled} disabled />);
        await vi.waitFor(() => expect(isShown()).toBe(false));
        await moveTo(elsewhere());
        await settle();
        rerender(<DisabledTooltip controlled={controlled} disabled={false} />);
        await settle();
        expect(isShown()).toBe(false);

        await moveTo(target());
        await vi.waitFor(() => expect(isShown()).toBe(true));
      },
    );
  });
});

describe('A number out of its limits', () => {
  describe.each<[string, State]>([
    ['disabled', { disabled: true }],
    ['disabled and focusable', { disabled: true, focusable: true }],
    ['read-only', { readOnly: true }],
  ])('in a field that is %s after the typing', (_, state) => {
    // Enter does not reach a field with the native `disabled`.
    it.each(state.disabled && !state.focusable ? ['blur'] : ['blur', 'keyboard'])(
      'is corrected once, on %s',
      async (reason) => {
        const onValueChange = vi.fn();
        const example = (props: State) => (
          <Page>
            <InputNumber
              aria-label="Quantity"
              data-testid="target"
              max={10}
              onValueChange={onValueChange}
              {...props}
            />
          </Page>
        );
        const { rerender } = render(example({}));
        await userEvent.fill(target(), '99');
        expect(target()).toHaveValue('99');
        onValueChange.mockClear();

        rerender(example(state));
        await settle();

        if (reason === 'keyboard') {
          await userEvent.keyboard('{Enter}');
        } else {
          elsewhere().focus();
        }

        await settle();
        rerender(example({}));

        await vi.waitFor(() => expect(target()).toHaveValue('10'));
        expect(target()).not.toHaveAttribute('aria-invalid');
        expect(onValueChange).toHaveBeenCalledExactlyOnceWith(
          10,
          expect.objectContaining({ reason }),
        );
      },
    );
  });
});

describe('A select that is disabled while its list is open', () => {
  it.each<[string, State]>([
    ['disabled', { disabled: true }],
    ['disabled and focusable', { disabled: true, focusable: true }],
  ])('keeps its value, %s', async (_, state) => {
    const onValueChange = vi.fn();
    const example = (props: State) => (
      <Page>
        <NativeSelect
          aria-label="Plan"
          data-testid="target"
          defaultValue="free"
          onValueChange={onValueChange}
          {...props}
        >
          <option value="free">Free</option>
          <option value="pro">Pro</option>
        </NativeSelect>
      </Page>
    );
    const { rerender } = render(example({}));

    target().focus();
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await settle();
    await userEvent.keyboard('{ArrowDown}');
    onValueChange.mockClear();
    const { value } = target() as HTMLSelectElement;

    rerender(example(state));
    await settle();
    await userEvent.keyboard('{ArrowUp}{Enter}');
    await settle();

    expect(target()).toHaveValue(value);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
