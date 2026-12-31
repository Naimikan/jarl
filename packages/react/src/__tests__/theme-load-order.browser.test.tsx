import { render } from '@testing-library/react';
import { describe, expect, inject, it, vi } from 'vitest';
import type { ReactNode } from 'react';

import { Button } from '@/components/button';
import { Checkbox } from '@/components/checkbox';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/dialog';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
} from '@/components/field';
import { Input, InputGroup, InputGroupAddon } from '@/components/input';
import { InputNumber, InputNumberDecrement, InputNumberIncrement } from '@/components/input-number';
import { NativeSelect } from '@/components/native-select';
import { Radio, RadioGroup } from '@/components/radio';
import { Switch, SwitchControl, SwitchThumb } from '@/components/switch';
import { Textarea } from '@/components/textarea';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/tooltip';

import { type Device, simulate } from './theme.test-utils';

// An app loads the CSS files of the components in any order, and a bundler may change it. Between two rules
// with the same specificity the last file wins, so each file is loaded last once: then every rule that can
// win does.

const themeStyles = inject('themeStyles');
const FILES = Object.keys(themeStyles).sort();

/** What a real browser shows one at a time, or only on some devices, as attributes and media that can be set. */
const STATES = {
  rest: [],
  hover: ['hover'],
  pressed: ['hover', 'active'],
  'keyboard focus': ['focus-visible'],
  // Together too: a rule of each state may set the same property.
  'hover and focus': ['hover', 'focus-visible'],
  'pressed and focus': ['hover', 'active', 'focus-visible'],
};

const DEVICES = {
  mouse: { hover: 'hover', pointer: 'fine' },
  'touch, in dark mode': { hover: 'none', pointer: 'coarse', 'color-scheme': 'dark' },
  'forced colors': { hover: 'hover', pointer: 'fine', 'forced-colors': 'active' },
  'reduced motion': { hover: 'hover', pointer: 'fine', 'prefers-reduced-motion': 'reduce' },
};

// Every token with a value of its own: two rules that pick a different one never look the same.
const TOKENS = [
  ...new Set(
    Object.values(themeStyles)
      .join('')
      .match(/--jarl-(?:color|palette|shadow)-[\w-]+/g),
  ),
]
  .map((name, index) => {
    const color = `rgb(${index + 1}, ${index % 7}, 99)`;

    return `${name}: ${name.startsWith('--jarl-shadow') ? `0 0 1px ${color}` : color};`;
  })
  .join('');

const FIELD_STATES = {
  plain: {},
  disabled: { disabled: true },
  'disabled and focusable': { disabled: true, focusable: true },
  invalid: { 'aria-invalid': true },
  'read-only': { readOnly: true },
} as const;

const STEPPERS = {
  native: undefined,
  button: <Button />,
  solid: <Button data-variant="solid" />,
  color: <Button data-color="blue" />,
  'solid color': <Button data-color="blue" data-variant="solid" />,
  'ghost color': <Button data-color="blue" data-variant="ghost" />,
  'outline color': <Button data-color="blue" data-variant="outline" />,
  hidden: <Button hidden />,
};

/** A RadioGroup has no `focusable`: it goes on each radio. */
const group = ({ focusable: _, ...state }: { focusable?: boolean }) => state;

/** The empty option is a placeholder with `required`. */
const OPTIONS = (
  <>
    <option value="">Choose a plan</option>
    <optgroup label="Paid">
      <option value="pro">Pro</option>
      <option disabled value="team">
        Team
      </option>
    </optgroup>
  </>
);

/** The closed field and each kind of list. */
const SELECTS = {
  closed: { required: true },
  'with a value': { defaultValue: 'pro' },
  'with rows': { defaultValue: 'pro', size: 3 },
  multiple: { defaultValue: ['pro'], multiple: true },
  'multiple, in one row': { defaultValue: ['pro'], multiple: true, size: 1 },
} as Record<string, object>;

/** Alone, and in the groups that change its room. */
const Selects = (state: object) =>
  Object.entries(SELECTS).map(([kind, props]) => {
    const select = (
      <NativeSelect aria-label={kind} {...props} {...state}>
        {OPTIONS}
      </NativeSelect>
    );

    return (
      <div key={kind}>
        {select}
        <InputGroup>{select}</InputGroup>
        <InputGroup>
          <InputGroupAddon>Plan</InputGroupAddon>
          {select}
          <InputGroupAddon>a month</InputGroupAddon>
        </InputGroup>
        <InputGroup>
          <InputGroupAddon data-placement="top">Plan</InputGroupAddon>
          <InputGroupAddon data-align="center">€</InputGroupAddon>
          {select}
          <InputGroupAddon>
            <Button>Apply</Button>
          </InputGroupAddon>
        </InputGroup>
        <InputGroup>
          {select}
          <InputGroupAddon data-placement="bottom">Billed each month</InputGroupAddon>
        </InputGroup>
        <div dir="rtl">{select}</div>
      </div>
    );
  });

/** A Field around each control, in the states that its label shows. */
const FieldParts = () => (
  <>
    {[{}, { required: true }, { disabled: true }, { disabled: true, focusable: true }].map(
      (state) => (
        <div key={Object.keys(state).join(' ')}>
          <Field>
            <FieldLabel>Name</FieldLabel>
            <Input {...state} />
            <FieldDescription>As in your passport.</FieldDescription>
            <FieldError>Write your name.</FieldError>
          </Field>
          <Field>
            <FieldLabel>Seats</FieldLabel>
            <InputGroup>
              <InputNumber {...state} />
              <InputGroupAddon>
                <InputNumberIncrement />
              </InputGroupAddon>
            </InputGroup>
            <FieldError />
          </Field>
          <Field>
            <FieldLabel>Plan</FieldLabel>
            <NativeSelect {...state}>{OPTIONS}</NativeSelect>
          </Field>
          <Field>
            <FieldLabel>Plans</FieldLabel>
            <InputGroup>
              <NativeSelect multiple {...state}>
                {OPTIONS}
              </NativeSelect>
              <InputGroupAddon>a month</InputGroupAddon>
            </InputGroup>
          </Field>
          <Field>
            <Checkbox {...state}>Accept</Checkbox>
          </Field>
          <Field>
            <Switch {...state}>Wi-Fi</Switch>
          </Field>
          <Field>
            <FieldLabel>Plan</FieldLabel>
            <RadioGroup {...group(state)} defaultValue="free">
              <Radio value="free">Free</Radio>
              <Field>
                <Radio value="pro">Pro</Radio>
                <FieldDescription>Ten projects.</FieldDescription>
              </Field>
              <Field>
                <FieldLabel>Which one</FieldLabel>
                <Input {...state} />
              </Field>
            </RadioGroup>
          </Field>
          <FieldGroup {...group(state)}>
            <FieldLegend>Topics</FieldLegend>
            <Checkbox>Events</Checkbox>
            <Field>
              <FieldLabel>Other</FieldLabel>
              <Input />
            </Field>
            <RadioGroup>
              <legend>How often</legend>
              <Radio value="daily">Daily</Radio>
            </RadioGroup>
            <FieldDescription>At least one.</FieldDescription>
            <FieldError>Choose one.</FieldError>
          </FieldGroup>
          <Field>
            <FieldLabel>Alerts</FieldLabel>
            <SwitchControl>
              <Switch {...state} />
              <SwitchThumb />
            </SwitchControl>
          </Field>
        </div>
      ),
    )}
  </>
);

/** Every class of the theme, and the components that are used together or on the same element. */
const Gallery = () => (
  <>
    <InputGroup>
      <InputNumber aria-label="Rooms" />
      <InputGroupAddon>
        <Tooltip open>
          <TooltipTrigger render={<InputNumberIncrement render={<Button />} />} />
          <TooltipContent data-arrow>One more</TooltipContent>
        </Tooltip>
      </InputGroupAddon>
    </InputGroup>

    <Button>Save</Button>
    <Button data-variant="solid">Save</Button>
    <Button data-color="blue" data-variant="ghost" disabled>
      Save
    </Button>

    {Object.entries(FIELD_STATES).map(([name, { ...state }]) => {
      const { readOnly: _, ...toggle } = state as { readOnly?: boolean };

      return (
        <div key={name}>
          <Input aria-label="Name" placeholder="Name" {...state} />
          <InputNumber aria-label="Guests" placeholder="0" {...state} />
          <Checkbox {...toggle}>Accept</Checkbox>
          <Radio value="a" {...toggle}>
            Free
          </Radio>
          <Radio aria-label="Pro" defaultChecked value="b" {...toggle} />
          <Switch {...toggle}>Wi-Fi</Switch>
          <InputGroup>
            <InputGroupAddon>
              <Checkbox aria-label="All" {...toggle} />
              <Switch aria-label="On" {...toggle} />
              <Radio aria-label="Exact" value="exact" {...toggle} />
              <Checkbox aria-label="Some" defaultChecked {...toggle} />
              <Switch aria-label="Off" defaultChecked {...toggle} />
              <Button hidden>More</Button>
            </InputGroupAddon>
            <Input aria-label="Search" {...state} />
            <InputGroupAddon>
              <Button data-variant="ghost" {...toggle}>
                Search
              </Button>
              <Button data-color="blue" focusable {...toggle}>
                Clear
              </Button>
            </InputGroupAddon>
          </InputGroup>
          <Selects {...toggle} />
          <Textarea aria-label="Message" placeholder="Message" {...state} />
          <Textarea aria-label="Notes" data-autogrow rows={3} {...state} />
          <InputGroup>
            <InputGroupAddon data-placement="top">To: Ada</InputGroupAddon>
            <InputGroupAddon>@</InputGroupAddon>
            <Textarea aria-label="Reply" data-autogrow {...state} />
            <InputGroupAddon>
              <Button {...toggle}>Send</Button>
            </InputGroupAddon>
            <InputGroupAddon data-placement="bottom">
              <span>0/200</span>
              <Button {...toggle}>Attach</Button>
            </InputGroupAddon>
          </InputGroup>
          {Object.entries(
            name === 'plain' || name === 'disabled' ? STEPPERS : { native: undefined },
          ).map(([kind, button]) => (
            <InputGroup key={kind}>
              <InputGroupAddon>
                <InputNumberDecrement render={button} />
              </InputGroupAddon>
              <InputNumber aria-label="Seats" {...state} />
              <InputGroupAddon>
                <InputNumberDecrement render={button} />
                <InputNumberIncrement render={button} />
              </InputGroupAddon>
              <InputGroupAddon>
                <InputNumberIncrement render={button} />
                <Button>Apply</Button>
              </InputGroupAddon>
            </InputGroup>
          ))}
        </div>
      );
    })}

    <InputGroup>
      <InputGroupAddon data-align="start">@</InputGroupAddon>
      <Input aria-label="User" />
      <InputGroupAddon data-align="center">
        <Button>Find</Button>
      </InputGroupAddon>
      <InputGroupAddon data-align="end">.com</InputGroupAddon>
      <InputGroupAddon data-placement="bottom">
        <Button>Attach</Button>
        <span>0/200</span>
      </InputGroupAddon>
    </InputGroup>
    <InputGroup>
      <Textarea aria-label="Code" cols={8} data-autogrow />
      <InputGroupAddon data-align="center">
        <Button>Check</Button>
      </InputGroupAddon>
    </InputGroup>
    {[1, 4, 5, 6, 8, 10].map((rows) => (
      <Textarea aria-label="Rows" cols={20} data-autogrow key={rows} rows={rows} />
    ))}

    <InputGroup>
      <InputGroupAddon data-placement="top">
        <InputNumberIncrement />
      </InputGroupAddon>
      <InputNumber aria-label="Seats" />
      <InputGroupAddon data-placement="bottom">
        <InputNumberDecrement />
      </InputGroupAddon>
    </InputGroup>
    <InputGroup>
      <InputNumber aria-label="Price" />
      <InputGroupAddon>€</InputGroupAddon>
    </InputGroup>
    <InputGroup>
      <InputGroupAddon data-placement="top">Up to 9</InputGroupAddon>
      <InputGroupAddon>
        <InputNumberDecrement />
      </InputGroupAddon>
      <InputNumber aria-label="Rooms" />
      <InputGroupAddon>
        <InputNumberIncrement />
      </InputGroupAddon>
      <InputGroupAddon data-placement="bottom">Per floor</InputGroupAddon>
    </InputGroup>
    <div className="jarl-switch-row">
      <Button>Rename</Button>
      <SwitchControl>
        <Switch aria-label="Alerts" defaultChecked />
        <SwitchThumb />
      </SwitchControl>
    </div>

    <label className="jarl-switch-row">
      <span>Location</span>
      <Switch invalid required />
    </label>
    <Checkbox invalid required>
      Accept
    </Checkbox>

    <FieldParts />

    <Dialog defaultOpen modal={false}>
      <DialogTrigger render={<Button data-variant="outline">Edit</Button>} />
      <DialogContent>
        <DialogTitle>Edit</DialogTitle>
        <DialogDescription>Change your name.</DialogDescription>
        <Input aria-label="Name" />
        <Checkbox>Public</Checkbox>
        <Radio value="a">Free</Radio>
        <NativeSelect aria-label="Plan">{OPTIONS}</NativeSelect>
        <FieldParts />
        <div className="jarl-dialog-footer">
          <DialogClose render={<Button>Close</Button>} />
          <DialogClose render={<Button data-variant="ghost">Cancel</Button>} />
          <DialogClose render={<Button data-variant="solid">Save</Button>} />
          <DialogClose render={<Button data-color="red">Delete</Button>} />
        </div>
      </DialogContent>
    </Dialog>
  </>
);

const Page = ({
  order,
  device,
  children,
}: {
  order: string[];
  device: Device;
  children: ReactNode;
}) => (
  <>
    <style>{`:root { color-scheme: ${device['color-scheme'] ?? 'light'}; ${TOKENS} }`}</style>
    {order.map((name) => (
      <style data-theme-file key={name}>
        {simulate(themeStyles[name] as string, device)}
      </style>
    ))}
    {children}
  </>
);

/** The properties that the theme sets, without its variables: what they change is in one of the others. */
const themeProperties = () => {
  const names = new Set<string>();
  const collect = (rules: CSSRuleList) => {
    for (const rule of rules) {
      const { style, cssRules } = rule as CSSStyleRule;

      for (const name of style ?? []) {
        names.add(name);
      }

      if (cssRules) {
        collect(cssRules);
      }
    }
  };

  for (const { sheet } of document.querySelectorAll<HTMLStyleElement>('style[data-theme-file]')) {
    collect((sheet as CSSStyleSheet).cssRules);
  }

  return [...names].filter((name) => !name.startsWith('--'));
};

const classesIn = (css: string) => [
  ...new Set([...css.matchAll(/\.(jarl-[\w-]+)/g)].map(([, name]) => name as string)),
];

const classesOf = (file: string) =>
  classesIn((themeStyles[file] as string).replace(/\/\*[\s\S]*?\*\//g, '')).filter(
    // The longest file name that fits: `jarl-input-number` is not of `input.css`.
    (name) =>
      FILES.filter((other) => `${name}-`.startsWith(`jarl-${other}-`)).sort(
        (a, b) => b.length - a.length,
      )[0] === file,
  );

/** Every selector, with its parents and without its pseudo-elements and simulated states. */
const selectorsOf = (rules: CSSRuleList, parent = ''): string[] =>
  [...rules].flatMap((rule) => {
    const { selectorText, cssRules } = rule as CSSStyleRule;
    let selector = parent;

    if (selectorText) {
      const own = selectorText.replace(/::[\w-]+|\[data-simulate-[^\]]+\]/g, '');

      selector = own.includes('&') || !parent ? own : `:is(${parent}) ${own}`;
      selector = selector.replaceAll('&', `:is(${parent})`);
    }

    return [
      ...(selectorText ? [selector] : []),
      ...(cssRules ? selectorsOf(cssRules, selector) : []),
    ];
  });

const describeElement = (element: Element) =>
  `${element.localName}.${[...element.classList].join('.')}[${element
    .getAttributeNames()
    .filter((name) => name.startsWith('data-') && !name.startsWith('data-simulate'))
    .join(' ')}]`;

const pseudoElements = (element: Element) => [
  '',
  ...['::before', '::after'].filter(
    (pseudo) => getComputedStyle(element, pseudo).content !== 'none',
  ),
  ...(element.matches('input, textarea') ? ['::placeholder'] : []),
  ...(element.matches('.jarl-dialog') ? ['::backdrop'] : []),
];

/** The color of a line that is not drawn: it changes with the order, and nobody sees it. */
const isUnseen = (computed: CSSStyleDeclaration, property: string) => {
  const [, line] = property.match(/^(border-.+|outline)-color$/) ?? [];

  return (
    line !== undefined &&
    (computed.getPropertyValue(`${line}-style`) === 'none' ||
      computed.getPropertyValue(`${line}-width`) === '0px')
  );
};

/** The dialog and the tooltip open after the first paint, and the tooltip finds its side later. */
const waitForOverlays = (container: Element) =>
  vi.waitFor(
    () => {
      expect(container.querySelector('.jarl-dialog')).not.toBeNull();
      expect(container.querySelector('.jarl-tooltip[data-side]')).not.toBeNull();
      expect(container.querySelector('[data-starting-style]')).toBeNull();
    },
    { timeout: 20_000 },
  );

/** The computed styles of every element, in each state: `label` → value of each property. */
const readStyles = async (order: string[], device: Device) => {
  const { container, unmount } = render(
    <Page device={device} order={order}>
      <Gallery />
    </Page>,
  );

  await waitForOverlays(container);

  const properties = themeProperties();
  const elements = [...container.querySelectorAll('[class*="jarl-"], svg')];
  const styles = new Map<string, Record<string, string>>();

  for (const [state, simulated] of Object.entries(STATES)) {
    for (const element of elements) {
      for (const name of simulated) {
        element.setAttribute(`data-simulate-${name}`, '');
      }
    }

    // A value halfway through its transition is not the one of the rule.
    for (const animation of document.getAnimations()) {
      animation.finish();
    }

    elements.forEach((element, index) => {
      const label = `${state}: ${describeElement(element)} (${index})`;

      for (const pseudo of pseudoElements(element)) {
        const computed = getComputedStyle(element, pseudo || null);

        styles.set(
          label + pseudo,
          Object.fromEntries(
            properties.map((property) => [
              property,
              isUnseen(computed, property) ? 'unseen' : computed.getPropertyValue(property),
            ]),
          ),
        );
      }
    });

    for (const element of elements) {
      for (const name of simulated) {
        element.removeAttribute(`data-simulate-${name}`);
      }
    }
  }

  unmount();

  return styles;
};

const compare = (
  expected: Awaited<ReturnType<typeof readStyles>>,
  styles: Awaited<ReturnType<typeof readStyles>>,
) =>
  [...new Set([...expected.keys(), ...styles.keys()])].flatMap((label) => {
    const before = expected.get(label);
    const after = styles.get(label);

    return Object.keys(before ?? after ?? {})
      .filter((property) => before?.[property] !== after?.[property])
      .map((property) => `${label} ${property}: ${before?.[property]} → ${after?.[property]}`);
  });

// The gallery is large, and CI is slow to render it.
describe('The theme, in any load order', { timeout: 120_000 }, () => {
  // The comparison only sees what the gallery shows: these three fail for a new component that is not there.
  describe('has in the gallery', () => {
    const renderGallery = async () => {
      const { container } = render(
        <Page device={{}} order={FILES}>
          <Gallery />
        </Page>,
      );

      await waitForOverlays(container);

      return container;
    };

    it('every class', async () => {
      const container = await renderGallery();
      const missing = FILES.flatMap(classesOf).filter(
        (name) => !container.querySelector(`.${name}`),
      );

      expect(missing).toEqual([]);
    });

    it('every rule about the components of two files', async () => {
      const container = await renderGallery();
      const missing = FILES.flatMap((file, index) => {
        const others = FILES.filter((name) => name !== file).flatMap(classesOf);
        const { sheet } = container.querySelectorAll<HTMLStyleElement>('style[data-theme-file]')[
          index
        ] as HTMLStyleElement;

        return selectorsOf((sheet as CSSStyleSheet).cssRules)
          .filter((selector) => classesIn(selector).some((name) => others.includes(name)))
          .filter((selector) => !container.querySelector(selector))
          .map((selector) => `${file}.css: ${selector}`);
      });

      expect(missing).toEqual([]);
    });

    it('every part that is a button, also rendered as a Button', async () => {
      const container = await renderGallery();
      const parts = [...container.querySelectorAll('button:not(.jarl-button)')].flatMap((button) =>
        [...button.classList].filter((name) => FILES.flatMap(classesOf).includes(name)),
      );
      const missing = [...new Set(parts)].filter(
        (name) => !container.querySelector(`.jarl-button.${name}`),
      );

      expect(parts).not.toEqual([]);
      expect(missing).toEqual([]);
    });
  });

  it('knows how to simulate every media query', () => {
    const unknown = FILES.flatMap((file) =>
      [...simulate(themeStyles[file] as string, {}).matchAll(/@media ([^{]+)/g)]
        .filter(([, query]) =>
          /[a-z]/.test((query as string).replace(/\((min|max)-width: 0px\)|\band\b/g, '')),
        )
        .map(([rule]) => `${file}.css: ${rule.trim()}`),
    );

    expect(unknown).toEqual([]);
  });

  it.each(Object.entries(DEVICES))('looks the same: %s', async (_, device) => {
    const expected = await readStyles(FILES, device);

    for (const last of FILES) {
      const order = [...FILES.filter((name) => name !== last), last];
      const differences = compare(expected, await readStyles(order, device));

      // Soft, to name every file that changes something. The first differences are enough to find the rule.
      expect
        .soft(differences.slice(0, 10), `${differences.length} differences with ${last}.css last`)
        .toEqual([]);
    }
  });
});
