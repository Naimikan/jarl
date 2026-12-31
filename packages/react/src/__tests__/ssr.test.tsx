// @vitest-environment node

import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactElement } from 'react';

import { Button, useButton } from '@/components/button';
import { Checkbox, useCheckbox } from '@/components/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  useDialog,
} from '@/components/dialog';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  useField,
} from '@/components/field';
import { Input, InputGroup, InputGroupAddon, useInput } from '@/components/input';
import {
  InputNumber,
  InputNumberDecrement,
  InputNumberIncrement,
  useInputNumber,
} from '@/components/input-number';
import { NativeSelect } from '@/components/native-select';
import { Radio, RadioGroup, useRadio } from '@/components/radio';
import { Switch, SwitchControl, SwitchThumb, useSwitch } from '@/components/switch';
import { Textarea } from '@/components/textarea';
import { Tooltip, TooltipContent, TooltipTrigger, useTooltip } from '@/components/tooltip';
import { useAnchored, useFloating } from '@/utilities/floating';

const NonNativeButton = () => <div {...useButton({ nativeButton: false })}>Save</div>;

const NonNativeCheckbox = () => <div {...useCheckbox({ nativeInput: false })}>Accept</div>;

const NonNativeSwitch = () => <div {...useSwitch({ nativeInput: false })}>Wi-Fi</div>;

const OwnRadio = () => <input aria-label="1 star" {...useRadio({ value: '1' })} />;

const TextArea = () => <textarea aria-label="Comment" {...useInput<HTMLTextAreaElement>({})} />;

const OwnSelect = () => <select {...useField({ name: 'country' })} />;

const HookNumber = () => (
  <input aria-label="Rating" {...useInputNumber({ defaultValue: 1 }).inputProps} />
);

const FloatingExample = ({ defaultOpen }: { defaultOpen: boolean }) => (
  <div {...useFloating({ defaultOpen }).getFloatingProps()}>Panel</div>
);

const AnchoredExample = ({ defaultOpen }: { defaultOpen: boolean }) => {
  const { getFloatingProps, getTriggerProps } = useAnchored({ defaultOpen, openOn: 'click' });

  return (
    <>
      <button type="button" {...getTriggerProps()}>
        Trigger
      </button>
      <div {...getFloatingProps()}>Tip</div>
    </>
  );
};

const TooltipExample = () => {
  const { getTooltipProps, getTriggerProps } = useTooltip({ id: 'tip' });

  return (
    <>
      <button type="button" {...getTriggerProps()}>
        Archive
      </button>
      <span {...getTooltipProps()}>For 30 days</span>
    </>
  );
};

const DialogExample = ({ defaultOpen }: { defaultOpen: boolean }) => {
  const { getDialogProps, getTitleProps } = useDialog({ defaultOpen });

  return (
    <div {...getDialogProps()}>
      <h2 {...getTitleProps()}>Title</h2>
    </div>
  );
};

// Elements that render in place. The components carry the class the theme styles; the hooks leave it
// to the element they are spread on.
const inPlace: [name: string, element: ReactElement, expected: string | RegExp][] = [
  ['Button', <Button key="b">Save</Button>, 'jarl-button'],
  [
    'Button disabled and focusable',
    <Button disabled focusable key="b">
      Save
    </Button>,
    'jarl-button',
  ],
  ['useButton on a non-native element', <NonNativeButton key="b" />, 'role="button"'],
  ['Checkbox', <Checkbox aria-label="Accept" key="c" />, 'jarl-checkbox'],
  [
    'Checkbox indeterminate',
    <Checkbox aria-label="Accept" indeterminate key="c" />,
    'jarl-checkbox',
  ],
  ['useCheckbox on a non-native element', <NonNativeCheckbox key="c" />, 'role="checkbox"'],
  [
    'RadioGroup with its value',
    <RadioGroup aria-label="Plan" defaultValue="free" key="r" name="plan">
      <Radio value="free">Free</Radio>
    </RadioGroup>,
    'checked=""',
  ],
  ['useRadio', <OwnRadio key="r" />, 'type="radio"'],
  [
    'Switch',
    <Switch defaultChecked key="s">
      Wi-Fi
    </Switch>,
    'role="switch"',
  ],
  [
    'Switch with content in its thumb',
    <SwitchControl key="s">
      <Switch aria-label="Dark mode" />
      <SwitchThumb>A</SwitchThumb>
    </SwitchControl>,
    'jarl-switch-thumb',
  ],
  ['useSwitch on a non-native element', <NonNativeSwitch key="s" />, 'role="switch"'],
  [
    'Field with its control already linked',
    <Field id="field" key="f">
      <FieldLabel htmlFor="email">Email</FieldLabel>
      <Input id="email" />
      <FieldDescription id="help">Help</FieldDescription>
      <FieldError />
    </Field>,
    'data-field-control="true"',
  ],
  [
    'FieldGroup with its help already linked',
    <FieldGroup key="g">
      <FieldLegend>Topics</FieldLegend>
      <FieldDescription>Help</FieldDescription>
    </FieldGroup>,
    /aria-describedby="(\S+) .*<p[^>]* id="\1"/,
  ],
  [
    'useField on a select',
    <Field key="f">
      <OwnSelect />
    </Field>,
    '<select name="country" id="',
  ],
  ['Input', <Input key="i" name="name" />, 'jarl-input'],
  ['InputNumber', <InputNumber aria-label="Amount" key="i" name="amount" />, 'role="spinbutton"'],
  [
    'InputNumber formatted, with a hidden input',
    <InputNumber
      aria-label="Price"
      defaultValue={2}
      format={{ style: 'currency', currency: 'EUR' }}
      key="i"
      locale="en-US"
      name="price"
    />,
    'value="2"',
  ],
  [
    'InputNumber with stepper buttons',
    <InputGroup key="i">
      <InputNumber aria-label="Quantity" defaultValue={1} />
      <InputGroupAddon>
        <InputNumberDecrement />
        <InputNumberIncrement />
      </InputGroupAddon>
    </InputGroup>,
    'jarl-input-number-increment',
  ],
  ['useInputNumber', <HookNumber key="i" />, 'aria-valuenow="1"'],
  [
    'InputGroup with an addon',
    <InputGroup key="i">
      <InputGroupAddon>€</InputGroupAddon>
      <Input aria-label="Price" />
    </InputGroup>,
    'jarl-input-group-addon',
  ],
  [
    'Textarea',
    <Textarea aria-label="Message" data-autogrow defaultValue="Hello" key="t" rows={3} />,
    'data-autogrow="true" rows="3">Hello</textarea>',
  ],
  [
    'NativeSelect',
    <NativeSelect aria-label="Plan" key="s" value="pro">
      <option value="free">Free</option>
      <option value="pro">Pro</option>
    </NativeSelect>,
    '<option value="pro" selected="">',
  ],
  ['useInput on a textarea', <TextArea key="i" />, '<textarea'],
  // Floating elements stay where they are rendered: the browser shows them in the top layer.
  ['useFloating closed', <FloatingExample defaultOpen={false} key="f" />, 'popover="manual"'],
  ['useFloating open', <FloatingExample defaultOpen key="f" />, 'data-state="open"'],
  ['useAnchored closed', <AnchoredExample defaultOpen={false} key="a" />, 'anchor-name:'],
  ['useAnchored open', <AnchoredExample defaultOpen key="a" />, 'position-area:bottom'],
  ['useDialog closed', <DialogExample defaultOpen={false} key="d" />, 'role="dialog"'],
  ['useDialog open', <DialogExample defaultOpen key="d" />, 'aria-modal="true"'],
  [
    'Dialog',
    <Dialog defaultOpen key="d">
      <DialogContent>
        <DialogTitle>Title</DialogTitle>
        <DialogDescription>Description</DialogDescription>
      </DialogContent>
    </Dialog>,
    'jarl-dialog-title',
  ],
  ['useTooltip', <TooltipExample key="t" />, 'aria-describedby="tip"'],
  [
    'Tooltip in a paragraph',
    <p key="t">
      <Tooltip defaultOpen>
        <TooltipTrigger>Archive</TooltipTrigger>
        <TooltipContent>For 30 days</TooltipContent>
      </Tooltip>
    </p>,
    'jarl-tooltip',
  ],
];

describe('server rendering', () => {
  // React reports server rendering problems (an effect hook misused, an invalid nesting) as errors.
  beforeEach(() => {
    vi.spyOn(console, 'error');
  });

  afterEach(() => {
    expect(console.error).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });

  it('imports every entry point without a DOM', async () => {
    // The root entry re-exports every other one in package.json.
    const entry = await import('@/index');

    expect(Object.keys(entry).length).toBeGreaterThan(0);
  });

  it.each(inPlace)('renders %s', (_name, element, expected) => {
    expect(renderToString(element)).toMatch(expected);
  });
});
