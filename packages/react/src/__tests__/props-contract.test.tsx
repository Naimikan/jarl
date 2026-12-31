import { fireEvent, render } from '@testing-library/react';
import {
  type ComponentType,
  cloneElement,
  createRef,
  isValidElement,
  lazy,
  type ReactElement,
  type ReactNode,
} from 'react';
import { describe, expect, it, vi } from 'vitest';

import * as jarl from '@/index';
import { stubPopoverApi } from '@/utilities/floating/hooks/popover.test-utils';

const {
  Button,
  Checkbox,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  Input,
  InputGroup,
  InputGroupAddon,
  InputNumber,
  InputNumberDecrement,
  InputNumberIncrement,
  NativeSelect,
  Radio,
  RadioGroup,
  Switch,
  SwitchControl,
  SwitchThumb,
  Textarea,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  useAnchored,
  useButton,
  useCheckbox,
  useField,
  useFloating,
  useRadio,
  useSwitch,
} = jarl;

stubPopoverApi();

type Given = Record<string, unknown>;

/**
 * Who wins when the consumer passes an attribute that Jarl sets. The attributes come from what each case
 * renders, so a new one is tested by itself, and is Jarl's unless its case lists it in `yours`.
 */
interface Case {
  /** Puts the props where the consumer writes them. */
  element: (props: Given) => ReactElement;
  /** The attributes that keep both values, the consumer's first. */
  joined?: string[];
  name: string;
  /** The state to try. The attributes with the name of one of these props are left out. */
  props?: Given;
  /** The attributes that the consumer can replace. Jarl keeps every other one, whatever they pass. */
  yours?: string[];
}

const NonNativeButton = (props: Given) => <div {...useButton({ ...props, nativeButton: false })} />;

const NonNativeCheckbox = (props: Given) => (
  <div {...useCheckbox<HTMLDivElement, Given>({ ...props, nativeInput: false })} />
);

const NonNativeSwitch = (props: Given) => (
  <div {...useSwitch<HTMLDivElement, Given>({ ...props, nativeInput: false })} />
);

const OwnRadio = (props: Given) => <input {...useRadio({ value: 'a', ...props })} />;

const FloatingPanel = (props: Given) => (
  <div {...useFloating({ defaultOpen: true }).getFloatingProps(props)} />
);

const AnchoredPanel = (props: Given) => (
  <div {...useAnchored({ defaultOpen: true }).getFloatingProps(props)} />
);

const inDialog = (part: ReactElement) => (
  <Dialog defaultOpen>
    <DialogContent aria-label="Dialog">{part}</DialogContent>
  </Dialog>
);

const inGroup = (part: ReactElement, value = 1) => (
  <InputGroup>
    <InputNumber aria-label="Quantity" defaultValue={value} max={5} />
    {part}
  </InputGroup>
);

const FieldControl = (props: Given) => <div {...useField(props)} />;

const inField = (part: ReactElement) => (
  <Field>
    <FieldLabel>Name</FieldLabel>
    {part}
    <FieldDescription>Help</FieldDescription>
  </Field>
);

const invalid = { invalid: true };
const disabled = { disabled: true, focusable: true };
const noTabStop = { focusable: false };

const cases: Case[] = [
  { name: 'Button', element: (p) => <Button {...p} />, yours: ['type'] },
  { name: 'Button, disabled', element: (p) => <Button {...p} />, props: disabled, yours: ['type'] },
  {
    name: 'Button, out of the tab order',
    element: (p) => <Button {...p} />,
    props: noTabStop,
    yours: ['tabindex', 'type'],
  },
  {
    name: 'useButton, non-native',
    element: (p) => <NonNativeButton {...p} />,
    yours: ['role', 'tabindex'],
  },
  {
    name: 'useButton, non-native, disabled',
    element: (p) => <NonNativeButton {...p} />,
    props: disabled,
    yours: ['role', 'tabindex'],
  },
  { name: 'Checkbox', element: (p) => <Checkbox {...p} /> },
  {
    name: 'Checkbox, invalid',
    element: (p) => <Checkbox {...p} />,
    props: invalid,
    yours: ['aria-invalid'],
  },
  {
    name: 'Checkbox, indeterminate',
    element: (p) => <Checkbox {...p} />,
    props: { indeterminate: true },
  },
  { name: 'Checkbox, disabled', element: (p) => <Checkbox {...p} />, props: disabled },
  {
    name: 'Checkbox, out of the tab order',
    element: (p) => <Checkbox {...p} />,
    props: noTabStop,
    yours: ['tabindex'],
  },
  {
    name: 'useCheckbox, non-native',
    element: (p) => <NonNativeCheckbox {...p} />,
    yours: ['role', 'tabindex'],
  },
  {
    name: 'useCheckbox, non-native, checked',
    element: (p) => <NonNativeCheckbox {...p} />,
    props: { defaultChecked: true },
    yours: ['role', 'tabindex'],
  },
  {
    name: 'useCheckbox, non-native, indeterminate',
    element: (p) => <NonNativeCheckbox {...p} />,
    props: { indeterminate: true },
    yours: ['role', 'tabindex'],
  },
  {
    name: 'useCheckbox, non-native, invalid',
    element: (p) => <NonNativeCheckbox {...p} />,
    props: invalid,
    yours: ['aria-invalid', 'role', 'tabindex'],
  },
  {
    name: 'useCheckbox, non-native, disabled',
    element: (p) => <NonNativeCheckbox {...p} />,
    props: disabled,
    yours: ['role', 'tabindex'],
  },
  { name: 'Switch', element: (p) => <Switch {...p} /> },
  {
    name: 'Switch, invalid',
    element: (p) => <Switch {...p} />,
    props: invalid,
    yours: ['aria-invalid'],
  },
  { name: 'Switch, disabled', element: (p) => <Switch {...p} />, props: disabled },
  {
    name: 'useSwitch, non-native',
    element: (p) => <NonNativeSwitch {...p} />,
    yours: ['tabindex'],
  },
  {
    name: 'useSwitch, non-native, invalid',
    element: (p) => <NonNativeSwitch {...p} />,
    props: invalid,
    yours: ['aria-invalid', 'tabindex'],
  },
  { name: 'SwitchControl', element: (p) => <SwitchControl {...p} /> },
  { name: 'SwitchThumb', element: (p) => <SwitchThumb {...p} />, yours: ['aria-hidden'] },
  { name: 'Radio', element: (p) => <Radio value="a" {...p} /> },
  {
    name: 'Radio, invalid',
    element: (p) => <Radio value="a" {...p} />,
    props: invalid,
  },
  {
    name: 'Radio, disabled',
    element: (p) => <Radio value="a" {...p} />,
    props: disabled,
  },
  {
    name: 'Radio, in a RadioGroup in a Field',
    element: (p) =>
      inField(
        <RadioGroup name="plan">
          <Radio value="a" {...p} />
        </RadioGroup>,
      ),
    joined: ['aria-describedby'],
    props: { required: true },
    yours: ['name'],
  },
  {
    name: 'Radio, in a disabled RadioGroup',
    element: (p) => (
      <RadioGroup aria-label="Plan" disabled name="plan">
        <Radio value="a" {...p} />
      </RadioGroup>
    ),
    yours: ['name'],
  },
  { name: 'useRadio', element: (p) => <OwnRadio {...p} /> },
  { name: 'RadioGroup', element: (p) => <RadioGroup {...p} /> },
  {
    name: 'RadioGroup, in a Field, required and invalid',
    element: (p) => inField(<RadioGroup {...p} />),
    joined: ['aria-describedby'],
    props: { invalid: true, required: true },
    yours: ['aria-invalid', 'aria-labelledby', 'aria-required', 'id'],
  },
  { name: 'Input', element: (p) => <Input {...p} />, yours: ['type'] },
  {
    name: 'Input, invalid',
    element: (p) => <Input {...p} />,
    props: invalid,
    yours: ['aria-invalid', 'type'],
  },
  { name: 'Input, disabled', element: (p) => <Input {...p} />, props: disabled, yours: ['type'] },
  {
    name: 'Input, out of the tab order',
    element: (p) => <Input {...p} />,
    props: noTabStop,
    yours: ['tabindex', 'type'],
  },
  { name: 'Textarea', element: (p) => <Textarea {...p} /> },
  {
    name: 'Textarea, invalid',
    element: (p) => <Textarea {...p} />,
    props: invalid,
    yours: ['aria-invalid'],
  },
  { name: 'Textarea, disabled', element: (p) => <Textarea {...p} />, props: disabled },
  { name: 'NativeSelect', element: (p) => <NativeSelect {...p} /> },
  {
    name: 'NativeSelect, invalid',
    element: (p) => <NativeSelect {...p} />,
    props: invalid,
    yours: ['aria-invalid'],
  },
  { name: 'NativeSelect, disabled', element: (p) => <NativeSelect {...p} />, props: disabled },
  {
    name: 'NativeSelect, out of the tab order',
    element: (p) => <NativeSelect {...p} />,
    props: noTabStop,
    yours: ['tabindex'],
  },
  { name: 'Field', element: (p) => <Field {...p} /> },
  {
    name: 'FieldGroup',
    element: (p) => (
      <FieldGroup {...p}>
        <FieldDescription>Help</FieldDescription>
      </FieldGroup>
    ),
    joined: ['aria-describedby'],
  },
  {
    name: 'FieldLegend',
    element: (p) => (
      <FieldGroup>
        <FieldLegend {...p} />
      </FieldGroup>
    ),
  },
  {
    name: 'FieldLabel',
    element: (p) => (
      <Field>
        <FieldLabel {...p} />
      </Field>
    ),
    yours: ['for', 'id'],
  },
  {
    name: 'FieldDescription',
    element: (p) => (
      <Field>
        <FieldDescription {...p} />
      </Field>
    ),
    yours: ['id'],
  },
  {
    name: 'FieldError',
    element: (p) => (
      <Field>
        <FieldError {...p} />
      </Field>
    ),
    yours: ['aria-atomic', 'aria-live', 'id'],
  },
  {
    name: 'FieldError, props on the element in render',
    element: (p) => (
      <Field>
        <FieldError render={<p {...p} />} />
      </Field>
    ),
    yours: ['aria-atomic', 'aria-live'],
  },
  {
    name: 'FieldError, role on the element in render',
    element: (p) => (
      <Field>
        <FieldError render={<p {...p} role="alert" />} />
      </Field>
    ),
  },
  {
    name: 'FieldDescription, props on the element in render',
    element: (p) => (
      <Field>
        <FieldDescription render={<p {...p}>Help</p>} />
      </Field>
    ),
  },
  {
    name: 'useField',
    element: (p) => inField(<FieldControl {...p} />),
    joined: ['aria-describedby'],
    yours: ['aria-labelledby', 'id'],
  },
  {
    name: 'Input, in a Field',
    element: (p) => inField(<Input {...p} />),
    joined: ['aria-describedby'],
    yours: ['id', 'type'],
  },
  {
    name: 'Textarea, in a Field',
    element: (p) => inField(<Textarea {...p} />),
    joined: ['aria-describedby'],
    yours: ['id'],
  },
  {
    name: 'NativeSelect, in a Field',
    element: (p) => inField(<NativeSelect {...p} />),
    joined: ['aria-describedby'],
    yours: ['id'],
  },
  {
    name: 'InputNumber, in a Field',
    element: (p) => inField(<InputNumber {...p} />),
    joined: ['aria-describedby'],
    yours: ['autocomplete', 'id', 'inputmode', 'spellcheck'],
  },
  {
    name: 'Checkbox, in a Field',
    element: (p) => inField(<Checkbox {...p} />),
    joined: ['aria-describedby'],
    yours: ['id'],
  },
  {
    name: 'Switch, in a Field',
    element: (p) => inField(<Switch {...p} />),
    joined: ['aria-describedby'],
    yours: ['id'],
  },
  { name: 'InputGroup', element: (p) => <InputGroup {...p} /> },
  { name: 'InputGroupAddon', element: (p) => inGroup(<InputGroupAddon {...p} />) },
  {
    name: 'InputNumber',
    element: (p) => <InputNumber {...p} />,
    props: { defaultValue: 2, max: 5, min: 1 },
    yours: ['autocomplete', 'id', 'inputmode', 'spellcheck'],
  },
  {
    name: 'InputNumber, out of range',
    element: (p) => <InputNumber {...p} />,
    props: { defaultValue: 9, max: 5 },
    yours: ['aria-invalid', 'autocomplete', 'id', 'inputmode', 'spellcheck'],
  },
  {
    name: 'InputNumber, formatted',
    element: (p) => <InputNumber {...p} />,
    props: { defaultValue: 2, format: { currency: 'EUR', style: 'currency' }, locale: 'en-US' },
    yours: ['aria-valuetext', 'autocomplete', 'id', 'inputmode', 'spellcheck'],
  },
  {
    name: 'InputNumber, disabled',
    element: (p) => <InputNumber {...p} />,
    props: disabled,
    yours: ['autocomplete', 'id', 'inputmode', 'spellcheck'],
  },
  {
    name: 'InputNumberIncrement',
    element: (p) => inGroup(<InputNumberIncrement {...p} />),
    yours: ['aria-label', 'tabindex', 'type'],
  },
  {
    name: 'InputNumberIncrement, at the limit',
    element: (p) => inGroup(<InputNumberIncrement {...p} />, 5),
    props: { focusable: true },
    yours: ['aria-label', 'tabindex', 'type'],
  },
  {
    name: 'InputNumberIncrement, disabled at the limit',
    element: (p) => inGroup(<InputNumberIncrement {...p} />, 5),
    yours: ['aria-label', 'tabindex', 'type'],
  },
  {
    name: 'InputNumberDecrement',
    element: (p) => inGroup(<InputNumberDecrement {...p} />),
    yours: ['aria-label', 'tabindex', 'type'],
  },
  {
    name: 'InputNumberIncrement, props on the element in render',
    element: (p) => inGroup(<InputNumberIncrement render={<Button {...p} />} />),
    yours: ['aria-label', 'tabindex', 'type'],
  },
  {
    name: 'InputNumberIncrement, text on the element in render',
    element: (p) => inGroup(<InputNumberIncrement render={<Button {...p}>More</Button>} />),
    yours: ['tabindex', 'type'],
  },
  {
    name: 'InputNumberDecrement, props on the element in render',
    element: (p) => inGroup(<InputNumberDecrement render={<Button {...p} />} />),
    yours: ['aria-label', 'tabindex', 'type'],
  },
  {
    name: 'InputNumberIncrement, at the limit, props on the element in render',
    element: (p) => inGroup(<InputNumberIncrement render={<Button {...p} />} />, 5),
    props: { focusable: true },
    yours: ['aria-label', 'tabindex', 'type'],
  },
  {
    name: 'DialogTrigger',
    element: (p) => (
      <Dialog>
        <DialogTrigger {...p} />
      </Dialog>
    ),
    yours: ['type'],
  },
  {
    name: 'DialogTrigger, disabled',
    element: (p) => (
      <Dialog>
        <DialogTrigger {...p} />
      </Dialog>
    ),
    props: disabled,
    yours: ['type'],
  },
  {
    name: 'DialogTrigger, non-native',
    element: (p) => (
      <Dialog>
        <DialogTrigger {...p} nativeButton={false} render={<div />} />
      </Dialog>
    ),
    yours: ['role', 'tabindex'],
  },
  {
    name: 'DialogTrigger, props on the element in render',
    element: (p) => (
      <Dialog>
        <DialogTrigger render={<Button {...p} />} />
      </Dialog>
    ),
    yours: ['type'],
  },
  {
    name: 'DialogTrigger, render as a function',
    element: (p) => (
      <Dialog>
        <DialogTrigger {...p} render={(props) => <Button {...props} />} />
      </Dialog>
    ),
    yours: ['type'],
  },
  {
    name: 'DialogTrigger, inside a TooltipTrigger',
    element: (p) => (
      <Dialog>
        <Tooltip>
          <TooltipTrigger render={<DialogTrigger render={<Button {...p}>Archive</Button>} />} />
          <TooltipContent>For 30 days</TooltipContent>
        </Tooltip>
      </Dialog>
    ),
    joined: ['aria-describedby'],
    yours: ['type'],
  },
  {
    name: 'DialogTrigger, disabled on the element in render',
    element: (p) => (
      <Dialog>
        <DialogTrigger render={<Button {...p} />} />
      </Dialog>
    ),
    props: disabled,
    yours: ['type'],
  },
  {
    name: 'DialogTrigger, non-native, props on the element in render',
    element: (p) => (
      <Dialog>
        <DialogTrigger nativeButton={false} render={<div {...p} />} />
      </Dialog>
    ),
    yours: ['role', 'tabindex'],
  },
  {
    name: 'DialogContent',
    element: (p) => (
      <Dialog defaultOpen>
        <DialogContent {...p}>
          <DialogTitle>Title</DialogTitle>
          <DialogDescription>Text</DialogDescription>
        </DialogContent>
      </Dialog>
    ),
  },
  { name: 'DialogTitle', element: (p) => inDialog(<DialogTitle {...p}>Title</DialogTitle>) },
  {
    name: 'DialogTitle, props on the element in render',
    element: (p) => inDialog(<DialogTitle render={<h3 {...p}>Title</h3>} />),
  },
  {
    name: 'DialogClose, type on the element in render',
    element: (p) =>
      inDialog(
        <DialogClose
          render={
            <Button {...p} type="submit">
              Save
            </Button>
          }
        />,
      ),
  },
  {
    name: 'DialogDescription, props on the element in render',
    element: (p) => inDialog(<DialogDescription render={<div {...p}>Text</div>} />),
  },
  {
    name: 'DialogDescription',
    element: (p) => inDialog(<DialogDescription {...p}>Text</DialogDescription>),
  },
  {
    name: 'DialogClose',
    element: (p) => inDialog(<DialogClose {...p}>Close</DialogClose>),
    yours: ['type'],
  },
  {
    name: 'DialogClose, props on the element in render',
    element: (p) => inDialog(<DialogClose render={<Button {...p}>Close</Button>} />),
    yours: ['type'],
  },
  {
    name: 'TooltipTrigger',
    element: (p) => (
      <Tooltip>
        <TooltipTrigger {...p}>Archive</TooltipTrigger>
        <TooltipContent>For 30 days</TooltipContent>
      </Tooltip>
    ),
    joined: ['aria-describedby'],
    yours: ['type'],
  },
  {
    name: 'TooltipTrigger, props on the element in render',
    element: (p) => (
      <Tooltip>
        <TooltipTrigger render={<Button {...p}>Archive</Button>} />
        <TooltipContent>For 30 days</TooltipContent>
      </Tooltip>
    ),
    joined: ['aria-describedby'],
    yours: ['type'],
  },
  {
    name: 'TooltipContent',
    element: (p) => (
      <Tooltip>
        <TooltipTrigger>Archive</TooltipTrigger>
        <TooltipContent {...p}>For 30 days</TooltipContent>
      </Tooltip>
    ),
  },
  { name: 'useFloating', element: (p) => <FloatingPanel {...p} /> },
  { name: 'useAnchored, panel', element: (p) => <AnchoredPanel {...p} /> },
];

/** The attributes whose prop has another name in React. */
const PROP_NAMES: Record<string, string> = {
  for: 'htmlFor',
  autocomplete: 'autoComplete',
  class: 'className',
  inputmode: 'inputMode',
  readonly: 'readOnly',
  spellcheck: 'spellCheck',
  tabindex: 'tabIndex',
};

/** Not the contract's: the mark of the element, and the state of a field. */
const LEFT_OUT = new Set(['data-testid', 'value']);

/** Each component's tests cover how these are merged. Here they are only passed as undefined. */
const MERGED = new Set(['class', 'style']);

/** The hooks that these cases reach through their component. */
const HOOKS_IN_COMPONENTS = ['useDialog', 'useInput', 'useInputNumber', 'useTooltip'];

/** What starts something, or changes the value: none of it runs while disabled (CONVENTIONS, rule 2). */
const ACTIONS = {
  onAuxClick: (target: Element) => fireEvent(target, new MouseEvent('auxclick', { bubbles: true })),
  onClick: fireEvent.click,
  onContextMenu: fireEvent.contextMenu,
  onCut: fireEvent.cut,
  onDoubleClick: fireEvent.doubleClick,
  onDragStart: fireEvent.dragStart,
  onDrop: fireEvent.drop,
  onKeyDown: (target: Element) => fireEvent.keyDown(target, { key: 'a' }),
  onKeyUp: (target: Element) => fireEvent.keyUp(target, { key: 'a' }),
  onMouseDown: fireEvent.mouseDown,
  onPaste: fireEvent.paste,
  onPointerDown: fireEvent.pointerDown,
  onTouchStart: fireEvent.touchStart,
};

/** Hover, focus and the end of a press: a tooltip can say why it is disabled, and a press can end. */
const REST = {
  onBlur: fireEvent.blur,
  onFocus: fireEvent.focus,
  onPointerCancel: fireEvent.pointerCancel,
  onPointerEnter: fireEvent.pointerEnter,
  onPointerLeave: fireEvent.pointerLeave,
  onPointerUp: fireEvent.pointerUp,
  onTouchEnd: fireEvent.touchEnd,
};

const FORM_CONTROLS = ['button', 'input', 'textarea', 'select'];

/** Renders a case disabled, and says which of the handlers ran. `null` if it cannot be disabled. */
const getCalls = (
  { element, props }: Case,
  handlers: Record<string, (target: Element) => unknown>,
  state: Given,
) => {
  const spies = Object.fromEntries(Object.keys(handlers).map((name) => [name, vi.fn()]));
  const onCard = vi.fn();
  const { baseElement, unmount } = render(
    // biome-ignore lint/a11y/noStaticElementInteractions: stands for a clickable card.
    // biome-ignore lint/a11y/useKeyWithClickEvents: stands for a clickable card.
    <div onChange={onCard} onClick={onCard} onDoubleClick={onCard}>
      {element({ ...props, ...state, ...spies, 'data-testid': 'target' })}
    </div>,
  );
  const target = baseElement.querySelector('[data-testid="target"]') as Element;
  const isNative =
    FORM_CONTROLS.includes(target.localName) &&
    (target.hasAttribute('disabled') || target.closest('fieldset[disabled]') !== null);
  const isDisabled = isNative || target.hasAttribute('data-disabled');

  if (isDisabled) {
    for (const [name, fire] of Object.entries(handlers)) {
      // happy-dom sends some clicks of a native disabled control, and no browser does.
      if (!(isNative && /^on(Double)?Click$/.test(name))) {
        fire(target);
      }
    }
  }

  unmount();

  const calls = Object.keys(spies).filter((name) => spies[name]?.mock.calls.length);

  if (onCard.mock.calls.length > 0) {
    calls.push('those of a container');
  }

  return isDisabled ? calls : null;
};

/** The element as a Server Component may send it: a reference that React resolves when it renders it. */
const defer = (element: ReactElement) =>
  lazy(
    () =>
      ({
        // biome-ignore lint/suspicious/noThenProperty: resolves at once, as what has already arrived does.
        then: (resolve: (module: unknown) => void) => resolve({ default: element }),
      }) as never,
  ) as unknown as ReactElement;

/** The same tree, with every element in a `render` deferred. */
const deferRenders = (node: ReactNode): ReactNode => {
  if (Array.isArray(node)) {
    return node.map(deferRenders);
  }

  if (!isValidElement<{ children?: ReactNode; render?: unknown }>(node)) {
    return node;
  }

  const { children, render: rendered } = node.props;
  const deferred = isValidElement(rendered)
    ? { render: defer(deferRenders(rendered) as ReactElement) }
    : {};

  return Array.isArray(children)
    ? cloneElement(node, deferred, ...children.map(deferRenders))
    : cloneElement(node, deferred, deferRenders(children));
};

/** `useId` counts across renders. */
const withoutIds = (html: string) => html.replace(/_r_\w+_/g, 'id');

const getHtml = (node: ReactNode) => {
  const { container, unmount } = render(node);
  const html = withoutIds(container.innerHTML);

  unmount();

  return html;
};

const propName = (attribute: string) => PROP_NAMES[attribute] ?? attribute;

const getAttributes = ({ element, props }: Case, given: Given = {}): Record<string, string> => {
  const { baseElement, unmount } = render(element({ ...props, ...given, 'data-testid': 'target' }));
  const target = baseElement.querySelector('[data-testid="target"]') as Element;
  const attributes = Object.fromEntries(
    target
      .getAttributeNames()
      .filter((name) => !LEFT_OUT.has(name))
      .map((name) => [name, withoutIds(target.getAttribute(name) ?? '')]),
  );

  unmount();

  return attributes;
};

/** A value that contradicts the one Jarl sets. */
const getOther = (attribute: string, value: string): unknown => {
  // An empty value is a boolean attribute that is on, such as `readonly`.
  if (value === 'true' || value === 'false' || value === '') {
    return value === 'false';
  }

  return attribute === 'tabindex' ? 7 : attribute === 'type' ? 'reset' : 'other';
};

describe('Props contract', () => {
  it('covers every component and hook', () => {
    const covered = new Set([
      ...cases.map(({ name }) => name.split(',')[0]),
      ...HOOKS_IN_COMPONENTS,
    ]);

    // The roots of these two render no element.
    expect(Object.keys(jarl).filter((name) => !covered.has(name))).toEqual(['Dialog', 'Tooltip']);
  });

  it('names every component for the React DevTools', () => {
    const components = Object.entries(jarl).filter(([name]) => /^[A-Z]/.test(name));

    for (const [name, component] of components) {
      expect((component as ComponentType).displayName).toBe(`Jarl.${name}`);
    }
  });

  it('finds what can be disabled', () => {
    const found = cases
      .filter((contract) => getCalls(contract, {}, disabled))
      .map(({ name }) => name.split(',')[0]);

    // Every other test of the disabled state is empty for what is missing here.
    expect([...new Set(found)].sort()).toEqual([
      'Button',
      'Checkbox',
      'DialogClose',
      'DialogTrigger',
      'Input',
      'InputNumber',
      'InputNumberDecrement',
      'InputNumberIncrement',
      'NativeSelect',
      'Radio',
      'Switch',
      'Textarea',
      'TooltipTrigger',
      'useButton',
      'useCheckbox',
      'useRadio',
      'useSwitch',
    ]);
  });

  describe.each(cases)('$name', (contract) => {
    const { joined = [], props = {}, yours = [] } = contract;

    it.each([
      ['disabled', { disabled: true, focusable: undefined }],
      ['disabled and focusable', disabled],
    ])('starts nothing while %s', (_, state) => {
      expect(getCalls(contract, ACTIONS, state) ?? []).toEqual([]);
    });

    it('starts nothing while something around it disables it', () => {
      expect(getCalls(contract, ACTIONS, {}) ?? []).toEqual([]);
    });

    it('keeps hover, focus and the end of a press while disabled and focusable', () => {
      const calls = getCalls(contract, REST, disabled);

      expect(calls ?? Object.keys(REST)).toEqual(Object.keys(REST));
    });

    it('gives the element the ref and the class', () => {
      const ref = createRef<Element>();
      const { baseElement, unmount } = render(
        contract.element({ ...props, className: 'yours', 'data-testid': 'target', ref }),
      );
      const target = baseElement.querySelector('[data-testid="target"]');

      expect(ref.current).toBe(target);
      expect(target?.classList.contains('yours')).toBe(true);
      unmount();
      expect(ref.current).toBe(null);
    });

    it('renders the same with the element in `render` deferred, as from a Server Component', () => {
      const element = contract.element({ ...props, 'data-testid': 'target' });

      expect(getHtml(deferRenders(element))).toBe(getHtml(element));
    });

    const getOwn = (attributes: Record<string, string>) =>
      Object.entries(attributes).filter(([name]) => !(propName(name) in props));

    it('keeps its attributes when they come as undefined, as from a wrapper that forwards them', () => {
      const attributes = getAttributes(contract);

      for (const [name] of getOwn(attributes)) {
        expect(getAttributes(contract, { [propName(name)]: undefined }), name).toEqual(attributes);
      }
    });

    it('lets the consumer replace only the attributes in `yours`', () => {
      const attributes = getAttributes(contract);
      const own = getOwn(attributes).filter(([name]) => !MERGED.has(name));

      expect(own.map(([name]) => name)).toEqual(expect.arrayContaining([...joined, ...yours]));

      for (const [name, value] of own) {
        const other = getOther(name, value);
        const expected = joined.includes(name)
          ? `${other} ${value}`
          : yours.includes(name)
            ? String(other)
            : value;

        // All of them: passing one must not change another.
        expect(getAttributes(contract, { [propName(name)]: other }), name).toEqual({
          ...attributes,
          [name]: expected,
        });
      }
    });
  });
});
