import { fireEvent, render } from '@testing-library/react';
import { describe, expect, inject, it, vi } from 'vitest';
import type { ReactElement } from 'react';

import { Button, useButton } from '@/components/button';
import { Checkbox, useCheckbox } from '@/components/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/dialog';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
} from '@/components/field';
import { Input, InputGroup, InputGroupAddon, useInput } from '@/components/input';
import { InputNumber, InputNumberDecrement, InputNumberIncrement } from '@/components/input-number';
import { NativeSelect } from '@/components/native-select';
import { Radio, RadioGroup } from '@/components/radio';
import { Switch, SwitchControl, SwitchThumb, useSwitch } from '@/components/switch';
import { Textarea } from '@/components/textarea';
import { Tooltip, TooltipContent } from '@/components/tooltip';
import { stubPopoverApi } from '@/utilities/floating/hooks/popover.test-utils';

stubPopoverApi();

declare module 'vitest' {
  export interface ProvidedContext {
    // Component folder in @jarl-ui/theme → its styles.css (see vitest.config.ts).
    themeStyles: Record<string, string>;
  }
}

// @jarl-ui/theme styles the `jarl-*` classes, the `data-*` attributes and the DOM structure these
// components render. Changing any of them is a breaking change for both packages: the snapshots make
// it visible in review, and the second test fails when the theme styles an attribute or a value the
// component never renders.

type RenderedElement = {
  className: string;
  data: Record<string, string>;
  children?: RenderedElement[];
};

const describeElement = (element: Element): RenderedElement => {
  const children = Array.from(element.children, describeElement);

  return {
    className: element.className,
    data: Object.fromEntries(
      element
        .getAttributeNames()
        .flatMap((name) =>
          name.startsWith('data-') ? [[name, element.getAttribute(name) ?? '']] : [],
        ),
    ),
    ...(children.length > 0 && { children }),
  };
};

const renderStates = (
  states: Record<string, ReactElement>,
  afterRender?: (element: Element) => void,
) => {
  const contract: Record<string, RenderedElement> = {};

  for (const [state, element] of Object.entries(states)) {
    const { container, unmount } = render(element);
    const rendered = container.firstElementChild as Element;

    afterRender?.(rendered);
    contract[state] = describeElement(rendered);
    unmount();
  }

  return contract;
};

// `name` and `name=value` for every data attribute rendered in any state, at any depth.
const renderedAttributes = (contract: Record<string, RenderedElement>) => {
  const attributes = new Set<string>();
  const collect = ({ data, children = [] }: RenderedElement) => {
    for (const [name, value] of Object.entries(data)) {
      attributes.add(name).add(`${name}=${value}`);
    }

    children.forEach(collect);
  };

  Object.values(contract).forEach(collect);

  return attributes;
};

// `name`, or `name=value` when the selector matches a value, for every data attribute in the styles.
const themeAttributes = (component: string) => {
  const css = inject('themeStyles')[component] ?? '';
  const attributes = [
    ...new Set(
      Array.from(css.matchAll(/\[(data-[a-z-]+)(?:=["']([^"']*)["'])?\]/g), ([, name, value]) =>
        value === undefined ? `${name}` : `${name}=${value}`,
      ),
    ),
  ];

  // Every theme file styles some state: none found means the file was not read as expected.
  if (attributes.length === 0) {
    throw new Error(`No data attributes found in the ${component} styles`);
  }

  return attributes.sort();
};

const unrendered = (
  component: string,
  contract: Record<string, RenderedElement>,
  themeOwned: string[] = [],
) => {
  const rendered = renderedAttributes(contract);

  return themeAttributes(component).filter(
    (each) => !(rendered.has(each) || themeOwned.includes(each.split('=')[0] ?? each)),
  );
};

const NonNativeButton = () => (
  <div className="jarl-button" {...useButton({ nativeButton: false })}>
    Save
  </div>
);

const NonNativeCheckbox = (props: { checked?: boolean; indeterminate?: boolean }) => (
  <div className="jarl-checkbox" {...useCheckbox({ nativeInput: false, ...props })} />
);

const NonNativeSwitch = (props: { checked?: boolean }) => (
  <div className="jarl-switch" {...useSwitch({ nativeInput: false, ...props })} />
);

const TextArea = (props: { disabled?: boolean; invalid?: boolean }) => (
  <textarea aria-label="Comment" className="jarl-input" {...useInput<HTMLTextAreaElement>(props)} />
);

describe('theme contract', () => {
  describe('Button', () => {
    const buttonContract = () => ({
      ...renderStates({
        default: <Button>Save</Button>,
        disabled: <Button disabled>Save</Button>,
        'disabled and focusable': (
          <Button disabled focusable>
            Save
          </Button>
        ),
      }),
      ...renderStates({ 'non-native, pressed with Space': <NonNativeButton /> }, (element) =>
        fireEvent.keyDown(element, { key: ' ' }),
      ),
    });

    it('renders the classes, data attributes and structure the theme styles', () => {
      expect(buttonContract()).toMatchInlineSnapshot(`
        {
          "default": {
            "className": "jarl-button",
            "data": {},
          },
          "disabled": {
            "className": "jarl-button",
            "data": {
              "data-disabled": "true",
            },
          },
          "disabled and focusable": {
            "className": "jarl-button",
            "data": {
              "data-disabled": "true",
            },
          },
          "non-native, pressed with Space": {
            "className": "jarl-button",
            "data": {
              "data-active": "true",
            },
          },
        }
      `);
    });

    it('the theme only styles attributes and values it renders, or the theme-owned ones', () => {
      // Set by the consumer through `buttonTheme()` from @jarl-ui/theme.
      expect(unrendered('button', buttonContract(), ['data-color', 'data-variant'])).toEqual([]);
    });
  });

  describe('Checkbox', () => {
    const checkboxContract = () =>
      renderStates({
        unchecked: <Checkbox aria-label="Accept" />,
        checked: <Checkbox aria-label="Accept" defaultChecked />,
        indeterminate: <Checkbox aria-label="Accept" indeterminate />,
        disabled: <Checkbox aria-label="Accept" disabled />,
        invalid: <Checkbox aria-label="Accept" invalid />,
        'non-native unchecked': <NonNativeCheckbox />,
        'non-native checked': <NonNativeCheckbox checked />,
        'non-native indeterminate': <NonNativeCheckbox indeterminate />,
        'with a label': <Checkbox>Accept</Checkbox>,
      });

    it('renders the classes, data attributes and structure the theme styles', () => {
      expect(checkboxContract()).toMatchInlineSnapshot(`
        {
          "checked": {
            "className": "jarl-checkbox",
            "data": {},
          },
          "disabled": {
            "className": "jarl-checkbox",
            "data": {
              "data-disabled": "true",
            },
          },
          "indeterminate": {
            "className": "jarl-checkbox",
            "data": {
              "data-indeterminate": "true",
            },
          },
          "invalid": {
            "className": "jarl-checkbox",
            "data": {
              "data-invalid": "true",
            },
          },
          "non-native checked": {
            "className": "jarl-checkbox",
            "data": {
              "data-state": "checked",
            },
          },
          "non-native indeterminate": {
            "className": "jarl-checkbox",
            "data": {
              "data-state": "indeterminate",
            },
          },
          "non-native unchecked": {
            "className": "jarl-checkbox",
            "data": {
              "data-state": "unchecked",
            },
          },
          "unchecked": {
            "className": "jarl-checkbox",
            "data": {},
          },
          "with a label": {
            "children": [
              {
                "className": "jarl-checkbox",
                "data": {},
              },
              {
                "className": "",
                "data": {},
              },
            ],
            "className": "jarl-checkbox-label",
            "data": {},
          },
        }
      `);
    });

    it('the theme only styles attributes and values it renders', () => {
      expect(unrendered('checkbox', checkboxContract())).toEqual([]);
    });
  });

  describe('Radio', () => {
    const radioContract = () =>
      renderStates(
        {
          group: (
            <RadioGroup aria-label="Plan" invalid>
              <Radio value="free">Free</Radio>
            </RadioGroup>
          ),
          disabled: <Radio aria-label="Free" disabled value="free" />,
          'reached with an arrow key in Safari': <Radio aria-label="Free" value="free" />,
        },
        (element) => {
          if (element instanceof HTMLInputElement) {
            element.focus();
            vi.spyOn(element, 'matches').mockReturnValue(false);
            fireEvent.click(element, { detail: 0 });
          }
        },
      );

    it('renders the classes, data attributes and structure the theme styles', () => {
      expect(radioContract()).toMatchInlineSnapshot(`
        {
          "disabled": {
            "className": "jarl-radio",
            "data": {
              "data-disabled": "true",
            },
          },
          "group": {
            "children": [
              {
                "children": [
                  {
                    "className": "jarl-radio",
                    "data": {
                      "data-invalid": "true",
                    },
                  },
                  {
                    "className": "",
                    "data": {},
                  },
                ],
                "className": "jarl-radio-label",
                "data": {},
              },
            ],
            "className": "jarl-radio-group",
            "data": {
              "data-invalid": "true",
            },
          },
          "reached with an arrow key in Safari": {
            "className": "jarl-radio",
            "data": {
              "data-focus-visible": "true",
            },
          },
        }
      `);
    });

    it('the theme only styles attributes and values it renders', () => {
      expect(unrendered('radio', radioContract())).toEqual([]);
    });
  });

  describe('Dialog', () => {
    const dialogContract = () =>
      renderStates({
        closed: (
          <Dialog>
            <DialogContent>
              <DialogTitle>Title</DialogTitle>
              <DialogDescription>Description</DialogDescription>
            </DialogContent>
          </Dialog>
        ),
        'open, modal': (
          <Dialog defaultOpen>
            <DialogContent>
              <DialogTitle>Title</DialogTitle>
            </DialogContent>
          </Dialog>
        ),
        'open, non-modal': (
          <Dialog defaultOpen modal={false}>
            <DialogContent aria-label="Title" />
          </Dialog>
        ),
      });

    it('renders the classes, data attributes and structure the theme styles', () => {
      expect(dialogContract()).toMatchInlineSnapshot(`
        {
          "closed": {
            "children": [
              {
                "className": "jarl-dialog-title",
                "data": {},
              },
              {
                "className": "jarl-dialog-description",
                "data": {},
              },
            ],
            "className": "jarl-dialog",
            "data": {
              "data-modal": "",
              "data-state": "closed",
            },
          },
          "open, modal": {
            "children": [
              {
                "className": "jarl-dialog-title",
                "data": {},
              },
            ],
            "className": "jarl-dialog",
            "data": {
              "data-modal": "",
              "data-state": "open",
            },
          },
          "open, non-modal": {
            "className": "jarl-dialog",
            "data": {
              "data-state": "open",
            },
          },
        }
      `);
    });

    it('the theme only styles attributes and values it renders, or the theme-owned ones', () => {
      expect(
        unrendered('dialog', dialogContract(), [
          // Set by the consumer through `dialogTheme()` from @jarl-ui/theme.
          'data-animation',
          'data-placement',
          // Set for the length of the enter and exit transitions.
          'data-starting-style',
          'data-ending-style',
        ]),
      ).toEqual([]);
    });
  });

  describe('Input', () => {
    const inputContract = () =>
      renderStates({
        default: <Input aria-label="Name" />,
        disabled: <Input aria-label="Name" disabled />,
        'disabled and focusable': <Input aria-label="Name" disabled focusable />,
        'read-only': <Input aria-label="Name" readOnly />,
        invalid: <Input aria-label="Name" invalid />,
        'useInput on a textarea': <TextArea disabled invalid />,
        group: (
          <InputGroup>
            <InputGroupAddon>€</InputGroupAddon>
            <Input aria-label="Price" invalid />
          </InputGroup>
        ),
        ...Object.fromEntries(
          [
            ...['start', 'center', 'end'].map((value) => ({ 'data-align': value })),
            ...['top', 'bottom'].map((value) => ({ 'data-placement': value })),
          ].map((props) => [
            Object.entries(props).join(),
            <InputGroupAddon key="a" {...props}>
              €
            </InputGroupAddon>,
          ]),
        ),
      });

    it('renders the classes and data attributes the theme styles', () => {
      expect(inputContract()).toMatchInlineSnapshot(`
        {
          "data-align,center": {
            "className": "jarl-input-group-addon",
            "data": {
              "data-align": "center",
            },
          },
          "data-align,end": {
            "className": "jarl-input-group-addon",
            "data": {
              "data-align": "end",
            },
          },
          "data-align,start": {
            "className": "jarl-input-group-addon",
            "data": {
              "data-align": "start",
            },
          },
          "data-placement,bottom": {
            "className": "jarl-input-group-addon",
            "data": {
              "data-placement": "bottom",
            },
          },
          "data-placement,top": {
            "className": "jarl-input-group-addon",
            "data": {
              "data-placement": "top",
            },
          },
          "default": {
            "className": "jarl-input",
            "data": {},
          },
          "disabled": {
            "className": "jarl-input",
            "data": {
              "data-disabled": "true",
            },
          },
          "disabled and focusable": {
            "className": "jarl-input",
            "data": {
              "data-disabled": "true",
            },
          },
          "group": {
            "children": [
              {
                "className": "jarl-input-group-addon",
                "data": {},
              },
              {
                "className": "jarl-input",
                "data": {
                  "data-invalid": "true",
                },
              },
            ],
            "className": "jarl-input-group",
            "data": {},
          },
          "invalid": {
            "className": "jarl-input",
            "data": {
              "data-invalid": "true",
            },
          },
          "read-only": {
            "className": "jarl-input",
            "data": {},
          },
          "useInput on a textarea": {
            "className": "jarl-input",
            "data": {
              "data-disabled": "true",
              "data-invalid": "true",
            },
          },
        }
      `);
    });

    it('the theme only styles attributes and values it renders', () => {
      expect(unrendered('input', inputContract())).toEqual([]);
    });
  });

  describe('NativeSelect', () => {
    const nativeSelectContract = () =>
      renderStates({
        default: <NativeSelect aria-label="Plan" />,
        'disabled and focusable': <NativeSelect aria-label="Plan" disabled focusable />,
        'disabled and invalid': <NativeSelect aria-label="Plan" disabled invalid />,
        group: (
          <InputGroup>
            <InputGroupAddon data-placement="top">Plan</InputGroupAddon>
            <NativeSelect aria-label="Plan" multiple />
            <InputGroupAddon data-align="start" data-placement="bottom">
              a month
            </InputGroupAddon>
          </InputGroup>
        ),
      });

    it('renders the classes and data attributes the theme styles', () => {
      expect(nativeSelectContract()).toMatchInlineSnapshot(`
        {
          "default": {
            "className": "jarl-input jarl-native-select",
            "data": {},
          },
          "disabled and focusable": {
            "className": "jarl-input jarl-native-select",
            "data": {
              "data-disabled": "true",
            },
          },
          "disabled and invalid": {
            "className": "jarl-input jarl-native-select",
            "data": {
              "data-disabled": "true",
              "data-invalid": "true",
            },
          },
          "group": {
            "children": [
              {
                "className": "jarl-input-group-addon",
                "data": {
                  "data-placement": "top",
                },
              },
              {
                "className": "jarl-input jarl-native-select",
                "data": {},
              },
              {
                "className": "jarl-input-group-addon",
                "data": {
                  "data-align": "start",
                  "data-placement": "bottom",
                },
              },
            ],
            "className": "jarl-input-group",
            "data": {},
          },
        }
      `);
    });

    it('the theme only styles attributes and values it renders', () => {
      expect(unrendered('native-select', nativeSelectContract())).toEqual([]);
    });
  });

  describe('Textarea', () => {
    const textareaContract = () =>
      renderStates({
        default: <Textarea aria-label="Message" />,
        growing: <Textarea aria-label="Message" data-autogrow rows={3} />,
        'data-autogrow={false}': <Textarea aria-label="Message" data-autogrow={false} />,
        'disabled and invalid': <Textarea aria-label="Message" disabled invalid />,
        group: (
          <InputGroup>
            <Textarea aria-label="Message" />
            <InputGroupAddon data-align="start" data-placement="bottom">
              0/200
            </InputGroupAddon>
          </InputGroup>
        ),
      });

    it('renders the classes and data attributes the theme styles', () => {
      expect(textareaContract()).toMatchInlineSnapshot(`
        {
          "data-autogrow={false}": {
            "className": "jarl-input jarl-textarea",
            "data": {
              "data-autogrow": "false",
            },
          },
          "default": {
            "className": "jarl-input jarl-textarea",
            "data": {},
          },
          "disabled and invalid": {
            "className": "jarl-input jarl-textarea",
            "data": {
              "data-disabled": "true",
              "data-invalid": "true",
            },
          },
          "group": {
            "children": [
              {
                "className": "jarl-input jarl-textarea",
                "data": {},
              },
              {
                "className": "jarl-input-group-addon",
                "data": {
                  "data-align": "start",
                  "data-placement": "bottom",
                },
              },
            ],
            "className": "jarl-input-group",
            "data": {},
          },
          "growing": {
            "className": "jarl-input jarl-textarea",
            "data": {
              "data-autogrow": "true",
            },
          },
        }
      `);
    });

    it('the theme only styles attributes and values it renders', () => {
      expect(unrendered('textarea', textareaContract())).toEqual([]);
    });
  });

  describe('InputNumber', () => {
    const inputNumberContract = () => ({
      ...renderStates({
        default: <InputNumber aria-label="Quantity" />,
        disabled: <InputNumber aria-label="Quantity" disabled />,
        invalid: <InputNumber aria-label="Quantity" invalid />,
        'with stepper buttons': (
          <InputGroup>
            <InputNumber aria-label="Quantity" defaultValue={1} min={1} />
            <InputGroupAddon>
              <InputNumberDecrement />
              <InputNumberIncrement />
            </InputGroupAddon>
          </InputGroup>
        ),
      }),
      ...renderStates(
        {
          'non-native stepper button, pressed with Space': (
            <InputGroup>
              <InputNumberIncrement nativeButton={false} render={<div>+</div>} />
              <InputNumber aria-label="Quantity" />
            </InputGroup>
          ),
        },
        (element) => fireEvent.keyDown(element.firstElementChild as Element, { key: ' ' }),
      ),
    });

    it('renders the classes and data attributes the theme styles', () => {
      expect(inputNumberContract()).toMatchInlineSnapshot(`
        {
          "default": {
            "className": "jarl-input jarl-input-number",
            "data": {},
          },
          "disabled": {
            "className": "jarl-input jarl-input-number",
            "data": {
              "data-disabled": "true",
            },
          },
          "invalid": {
            "className": "jarl-input jarl-input-number",
            "data": {
              "data-invalid": "true",
            },
          },
          "non-native stepper button, pressed with Space": {
            "children": [
              {
                "className": "jarl-input-number-increment",
                "data": {
                  "data-active": "true",
                },
              },
              {
                "className": "jarl-input jarl-input-number",
                "data": {},
              },
            ],
            "className": "jarl-input-group",
            "data": {},
          },
          "with stepper buttons": {
            "children": [
              {
                "className": "jarl-input jarl-input-number",
                "data": {},
              },
              {
                "children": [
                  {
                    "children": [
                      {
                        "children": [
                          {
                            "className": "",
                            "data": {},
                          },
                        ],
                        "className": "",
                        "data": {},
                      },
                    ],
                    "className": "jarl-input-number-decrement",
                    "data": {
                      "data-disabled": "true",
                    },
                  },
                  {
                    "children": [
                      {
                        "children": [
                          {
                            "className": "",
                            "data": {},
                          },
                        ],
                        "className": "",
                        "data": {},
                      },
                    ],
                    "className": "jarl-input-number-increment",
                    "data": {},
                  },
                ],
                "className": "jarl-input-group-addon",
                "data": {},
              },
            ],
            "className": "jarl-input-group",
            "data": {},
          },
        }
      `);
    });

    it('the theme only styles attributes and values it renders', () => {
      expect(
        // Set by the consumer on the addon: in the contract of Input.
        unrendered('input-number', inputNumberContract(), ['data-placement']),
      ).toEqual([]);
    });
  });

  describe('Field', () => {
    const fieldContract = () =>
      renderStates({
        field: (
          <Field>
            <FieldLabel>Email</FieldLabel>
            <Input disabled />
            <FieldDescription>Help</FieldDescription>
            <FieldError>Error</FieldError>
          </Field>
        ),
        group: (
          <FieldGroup disabled>
            <FieldLegend>Topics</FieldLegend>
            <Checkbox>Events</Checkbox>
            <FieldError>Error</FieldError>
          </FieldGroup>
        ),
      });

    it('renders the classes, data attributes and structure the theme styles', () => {
      expect(fieldContract()).toMatchInlineSnapshot(`
        {
          "field": {
            "children": [
              {
                "className": "jarl-field-label",
                "data": {},
              },
              {
                "className": "jarl-input",
                "data": {
                  "data-disabled": "true",
                  "data-field-control": "true",
                },
              },
              {
                "className": "jarl-field-description",
                "data": {},
              },
              {
                "className": "jarl-field-error",
                "data": {},
              },
            ],
            "className": "jarl-field",
            "data": {},
          },
          "group": {
            "children": [
              {
                "className": "jarl-field-legend",
                "data": {},
              },
              {
                "children": [
                  {
                    "className": "jarl-checkbox",
                    "data": {},
                  },
                  {
                    "className": "",
                    "data": {},
                  },
                ],
                "className": "jarl-checkbox-label",
                "data": {},
              },
              {
                "className": "jarl-field-error",
                "data": {},
              },
            ],
            "className": "jarl-field-group",
            "data": {},
          },
        }
      `);
    });

    it('the theme only styles attributes and values it renders', () => {
      expect(unrendered('field', fieldContract())).toEqual([]);
    });
  });

  describe('Switch', () => {
    const switchContract = () =>
      renderStates({
        off: <Switch aria-label="Wi-Fi" />,
        on: <Switch aria-label="Wi-Fi" defaultChecked />,
        disabled: <Switch aria-label="Wi-Fi" disabled />,
        invalid: <Switch aria-label="Wi-Fi" invalid />,
        'non-native off': <NonNativeSwitch />,
        'non-native on': <NonNativeSwitch checked />,
        'with a label': <Switch>Wi-Fi</Switch>,
        'with content in the thumb': (
          <SwitchControl>
            <Switch aria-label="Wi-Fi" />
            <SwitchThumb>A</SwitchThumb>
          </SwitchControl>
        ),
      });

    it('renders the classes, data attributes and structure the theme styles', () => {
      expect(switchContract()).toMatchInlineSnapshot(`
        {
          "disabled": {
            "className": "jarl-switch",
            "data": {
              "data-disabled": "true",
            },
          },
          "invalid": {
            "className": "jarl-switch",
            "data": {
              "data-invalid": "true",
            },
          },
          "non-native off": {
            "className": "jarl-switch",
            "data": {
              "data-state": "unchecked",
            },
          },
          "non-native on": {
            "className": "jarl-switch",
            "data": {
              "data-state": "checked",
            },
          },
          "off": {
            "className": "jarl-switch",
            "data": {},
          },
          "on": {
            "className": "jarl-switch",
            "data": {},
          },
          "with a label": {
            "children": [
              {
                "className": "jarl-switch",
                "data": {},
              },
              {
                "className": "",
                "data": {},
              },
            ],
            "className": "jarl-switch-label",
            "data": {},
          },
          "with content in the thumb": {
            "children": [
              {
                "className": "jarl-switch",
                "data": {},
              },
              {
                "className": "jarl-switch-thumb",
                "data": {},
              },
            ],
            "className": "jarl-switch-control",
            "data": {},
          },
        }
      `);
    });

    it('the theme only styles attributes and values it renders', () => {
      expect(unrendered('switch', switchContract())).toEqual([]);
    });
  });

  describe('Tooltip', () => {
    const sides = ['top', 'right', 'bottom', 'left'] as const;
    const tooltipContract = () =>
      renderStates({
        closed: (
          <Tooltip>
            <TooltipContent>Message</TooltipContent>
          </Tooltip>
        ),
        ...Object.fromEntries(
          sides.map((side) => [
            `open, ${side}`,
            <Tooltip defaultOpen key={side} placement={side}>
              <TooltipContent>Message</TooltipContent>
            </Tooltip>,
          ]),
        ),
      });

    it('renders the classes and data attributes the theme styles', () => {
      const contract = tooltipContract();

      expect({ closed: contract.closed, open: contract['open, top'] }).toMatchInlineSnapshot(`
        {
          "closed": {
            "className": "jarl-tooltip",
            "data": {
              "data-align": "center",
              "data-side": "top",
              "data-state": "closed",
            },
          },
          "open": {
            "className": "jarl-tooltip",
            "data": {
              "data-align": "center",
              "data-side": "top",
              "data-state": "open",
            },
          },
        }
      `);
    });

    it('the theme only styles attributes and values it renders, or the theme-owned ones', () => {
      expect(
        unrendered('tooltip', tooltipContract(), [
          // Set by the consumer through `tooltipTheme()` from @jarl-ui/theme.
          'data-animation',
          'data-arrow',
          // Set for the length of the enter and exit transitions.
          'data-starting-style',
          'data-ending-style',
        ]),
      ).toEqual([]);
    });
  });
});
