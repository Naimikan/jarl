---
name: jarl
description: Build and review React UI with Jarl, the headless components of @jarl-ui/react and the optional CSS of @jarl-ui/theme. Use it when a project has either package and you add, style, fix or review a button, checkbox, radio group, switch, select or dropdown, text, multi-line text or number field, form field with a label and an error, dialog, tooltip, popover or another floating element.
---

# Jarl

Jarl has two npm packages: `@jarl-ui/react`, components and hooks with behavior, keyboard support and ARIA
but no styles, and `@jarl-ui/theme`, optional styles in plain CSS.

## Before you write code

1. Check that `package.json` has `@jarl-ui/react`, and whether it has `@jarl-ui/theme`. Both must have the
   same version. Do not add the theme to a project that styles Jarl itself unless the user asks for it.
2. Read the page of each component you use. https://naimikan.github.io/jarl/llms.txt lists them all.
3. The docs describe the `main` branch, which can be ahead of the installed version. The types are what the
   project has: when they differ from the docs, follow the types. In `node_modules/@jarl-ui/react/dist` they
   are in `components/<name>/types/`, with the name of the entry point (`components/input-number/types/`), and
   in `utilities/floating/types/` for `useFloating` and `useAnchored`.

Do not guess a prop or a component from other libraries. If it is not in the docs or the types, Jarl does not
have it: say so, and use a native element or your own CSS.

## Entry points

| Import from                   | What it has                                                                                                |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `@jarl-ui/react/button`       | `Button`, `useButton`                                                                                      |
| `@jarl-ui/react/checkbox`     | `Checkbox`, `useCheckbox`                                                                                  |
| `@jarl-ui/react/field`        | `Field`, `FieldLabel`, `FieldDescription`, `FieldError`, `FieldGroup`, `FieldLegend`, `useField`           |
| `@jarl-ui/react/input`        | `Input`, `InputGroup`, `InputGroupAddon`, `useInput`                                                       |
| `@jarl-ui/react/input-number` | `InputNumber`, `InputNumberDecrement`, `InputNumberIncrement`, `useInputNumber`                            |
| `@jarl-ui/react/native-select` | `NativeSelect`                                                                                             |
| `@jarl-ui/react/radio`        | `RadioGroup`, `Radio`, `useRadio`                                                                          |
| `@jarl-ui/react/switch`       | `Switch`, `SwitchControl`, `SwitchThumb`, `useSwitch`                                                      |
| `@jarl-ui/react/textarea`     | `Textarea`                                                                                                 |
| `@jarl-ui/react/dialog`       | `Dialog`, `DialogTrigger`, `DialogContent`, `DialogTitle`, `DialogDescription`, `DialogClose`, `useDialog` |
| `@jarl-ui/react/tooltip`      | `Tooltip`, `TooltipTrigger`, `TooltipContent`, `useTooltip`                                                |
| `@jarl-ui/react/floating`     | `useFloating`, `useAnchored`                                                                               |
| `@jarl-ui/theme`              | `buttonTheme`, `dialogTheme`, `tooltipTheme`, `palette`                                                    |

Each part is a named export: `DialogContent`, not `Dialog.Content`.

## Rules

- **No design props.** There is no `variant`, `color` or `size`. With the theme, spread its helper; without
  it, use `className` and your own CSS.
- **No `as` or `asChild`.** `DialogTrigger`, `DialogTitle`, `DialogDescription`, `DialogClose`, `TooltipTrigger`,
  `FieldDescription`, `FieldError`, `InputNumberIncrement` and `InputNumberDecrement` take `render`:
  `<DialogTrigger render={<Button>Open</Button>} />`.
- **With `render`, everything goes on your element**: its text, `disabled`, `onClick`, `ref`, `aria-label`.
  Without it, the part is the button and takes them: `<DialogTrigger disabled>Open</DialogTrigger>`. Do not split
  them between the two. A component of yours in `render` has to pass the props and the `ref` it gets to its element.
  Exceptions, on the part: `nativeButton={false}` for an element that is not a `<button>`, and `disabled` for one that
  cannot be disabled, such as a `<div>`.
- **Server Components can render every component**, with an element in `render` too. A file needs `'use client'` when it
  passes an event handler, a `ref` or a function in `render`, or calls a Jarl hook. Move only what needs it, not the page.
- **A link is an `<a>`**, or the router's link, with the `jarl-button` class when it has to look like a
  button. Do not put it inside a `Button` or navigate from `onClick`.
- **Style the state, do not copy it.** Components expose it as `data-*` attributes (`data-disabled`,
  `data-invalid`, `data-state`) or leave it to the native selector (`:checked` on a `Checkbox` or a `Switch`).
- **`Switch` is for a setting that applies at once.** When a submit button sends the change, use `Checkbox`.
  Pass its text as children, which puts it in a `<label>`, or write the `<label>` yourself, as in the settings
  example below: with only `aria-labelledby`, pressing the text does nothing. To put an icon in it, render it
  without children in a `SwitchControl`, with a `SwitchThumb` after it, and put the `<label>` around the control.
- **`RadioGroup` holds the value, not each `Radio`.** `name`, `value` or `defaultValue`, `onValueChange`, `required`,
  `invalid` and `disabled` go on the group, and `null` is no choice. It is one control inside a `Field`: the question
  goes in `FieldLabel`. Without a `Field`, name it with `aria-label` or a `<legend>`.
- **`Input`, `Textarea`, `NativeSelect`, `Checkbox`, `Radio` and `Switch` are native controls.** `name`, `value`, `required`, `ref` and `onChange` work as on
  an `<input>`, and a form library can register them like any other field.
- **`Field` links a label, a help text and an error with one control, and keeps no value.** `Input`, `InputNumber`,
  `Textarea`, `NativeSelect`, `Checkbox`, `RadioGroup` and `Switch` connect by themselves: write no `id`, `htmlFor` or `aria-describedby`. `invalid`, `required` and
  `disabled` go on the control, not on the `Field`. For any other control, such as an `<input type="range">`, call `useField(props)` in
  a component inside the `Field`. A `Checkbox` or a `Switch` with children takes no `FieldLabel`.
  The theme adds an asterisk to the text of a `required` control: do not write another one. In a `jarl-switch-row`, it
  needs the text in a `<span>`.
- **`FieldGroup` is for several controls that answer one question**, such as a list of checkboxes. `FieldLegend` goes first
  in it, and a `FieldDescription` or a `FieldError` directly in it is about the whole group. Its error marks no control:
  pass `invalid` to the ones that are wrong. When a control needs its own help or error, put it in its own `Field`.
- **`Textarea` grows with its text with `data-autogrow`**, which the theme reads. Do not measure its height in an effect.
  `rows` is the minimum and `--jarl-textarea-max-rows`, a CSS variable, the maximum. Without the theme, use
  `field-sizing: content` in your CSS.
- **`NativeSelect` is a `<select>`: write `<option>` and `<optgroup>` in it.** It has no `placeholder` and no `readOnly`.
  With nothing chosen at first, make the first option `<option value="">Choose…</option>`, enabled, and add `required`. For a
  value that shows and cannot be changed, use `disabled` with `focusable`. Values are strings: convert a number in
  `value` and `onValueChange`. With `multiple`, they use an array, and a list of `Checkbox` is easier to use.
- **An `InputGroupAddon` goes beside the field, in the order you write it.** With the theme, `data-placement="bottom"` (or
  `top`) puts it in a row of its own inside the frame: write the `top` ones first in the group and the `bottom` ones
  last, which is the order of `Tab`. `data-align` (`start`, `center`, `end`) moves it next to a
  `Textarea`. A character counter is the `FieldDescription` of the `Field`, below the control or in such an addon.
  An addon that does not fit at the side goes to another row by itself: do not write a media query for it. To keep a
  group in one row, such as in a table, give it a `min-inline-size`.
- **`InputNumber` changes a typed number out of `min` and `max` to the limit.** It says nothing. Where a wrong number
  matters, such as a payment, pass `keepOutOfRange`: the number stays, invalid, and stops the form, but not with
  `noValidate`, where you stop it. Say what is wrong in a `FieldError`.
- **`InputNumber` is not registered in a form library.** Its value is a number or `null`: pass `value` and
  `onValueChange`, through the library's wrapper for controlled fields. In a plain form, `name` is enough.
- **`Button` is `type="button"` by default.** Pass `type="submit"` in a form.
- **With a hook, your `ref`, `style` and event handlers go inside its functions**, such as
  `<div {...getFloatingProps({ onKeyDown, ref: menuRef })}>`. Next to the spread they replace the hook's, with
  no type error: with `<div {...getFloatingProps()} ref={menuRef}>`, the element never opens. `role` and
  `aria-*` can go next to it.

## Theme

Load it once, at the root of the application, and let the page choose its color mode:

```css
@import "@jarl-ui/theme/index.css";

:root {
  color-scheme: light dark;
}
```

Its rules are in the `jarl` cascade layer, so CSS outside a layer overrides them without `!important` or more
specificity. To change one value, set the component's variable, such as `--jarl-button-radius`.

In your own CSS, use the semantic colors, which follow the mode:

| Color                           | For                                                                      |
| ------------------------------- | ------------------------------------------------------------------------ |
| `--jarl-color-text`             | Text and icons                                                           |
| `--jarl-color-danger`           | Error messages                                                           |
| `--jarl-color-surface`          | The page and what sits on it. The theme does not paint the page: you do  |
| `--jarl-color-surface-floating` | What floats over the page, such as a menu, with `--jarl-shadow-floating` |
| `--jarl-color-surface-hover`    | An item of the page under the pointer, not of a menu or a dialog         |
| `--jarl-color-border`           | Borders that only separate, such as the edge of a card                   |
| `--jarl-color-border-control`   | Borders that show where a control is, such as a slider                   |
| `--jarl-color-focus`            | The focus ring                                                           |

In dark mode, `surface-hover` is the same color as `surface-floating`. For an item of a menu under the pointer
or with the focus, use a tint: `color-mix(in srgb, currentColor 8%, transparent)`. On that tint,
`--jarl-color-danger` is hard to read in light mode: for the text of an action that loses something, such as Delete, use
`light-dark(var(--jarl-palette-red-600), var(--jarl-palette-red-300))`.

A palette color, such as `--jarl-palette-gray-500`, is the same in both modes: on its own, it is hard to read
in one of them. When no semantic color fits, pick a shade for each mode with `light-dark()`. For secondary
text, such as a hint:

```css
.hint {
  color: light-dark(var(--jarl-palette-gray-500), var(--jarl-palette-gray-400));
}
```

In forced colors, such as the contrast themes of Windows, the browser replaces your backgrounds and removes the
shadows. The theme covers Jarl's components. In what you build, a state that is only a fill, such as the selected
tab or chip, cannot be seen there. Give the control a border, which can be transparent because
forced colors show it, and the state system colors:

```css
.tab,
.chip {
  border: 1px solid transparent;
}

@media (forced-colors: active) {
  .tab[aria-selected="true"],
  .chip:has(:checked) {
    color: HighlightText;
    background-color: Highlight;
    forced-color-adjust: none;
  }
}
```

With Tailwind CSS v4, `jarl` goes between `base` and `components`, before the imports:

```css
@layer theme, base, jarl, components, utilities;

@import "tailwindcss";
@import "@jarl-ui/theme/index.css";
```

## Examples

A button and a link that looks like one:

```tsx
import { Button } from '@jarl-ui/react/button';
import { buttonTheme } from '@jarl-ui/theme';

export const Actions = () => (
  <>
    <Button type="submit" {...buttonTheme({ color: 'blue', variant: 'solid' })}>
      Save
    </Button>
    <a className="jarl-button" href="/docs" {...buttonTheme({ variant: 'outline' })}>
      Read the docs
    </a>
  </>
);
```

A field with its label, its help and its error. `FieldError` is always rendered, empty while there is no error, or a
screen reader may not announce it:

```tsx
import { Field, FieldDescription, FieldError, FieldLabel } from '@jarl-ui/react/field';
import { Input } from '@jarl-ui/react/input';

export const EmailField = ({ error }: { error?: string }) => (
  <Field>
    <FieldLabel>Email</FieldLabel>
    <Input autoComplete="email" invalid={Boolean(error)} name="email" type="email" />
    <FieldDescription>We send the invoices here.</FieldDescription>
    <FieldError>{error}</FieldError>
  </Field>
);
```

One choice from a list. The question is the `FieldLabel`, and the props of the choice go on the group:

```tsx
import { Field, FieldError, FieldLabel } from '@jarl-ui/react/field';
import { Radio, RadioGroup } from '@jarl-ui/react/radio';

export const SeatField = ({ error }: { error?: string }) => (
  <Field>
    <FieldLabel>Seat</FieldLabel>
    <RadioGroup invalid={Boolean(error)} name="seat" required>
      <Radio value="window">Window</Radio>
      <Radio value="aisle">Aisle</Radio>
    </RadioGroup>
    <FieldError>{error}</FieldError>
  </Field>
);
```

A number the application controls:

```tsx
'use client';

import { useState } from 'react';

import { InputGroup, InputGroupAddon } from '@jarl-ui/react/input';
import {
  InputNumber,
  InputNumberDecrement,
  InputNumberIncrement,
} from '@jarl-ui/react/input-number';

export const Guests = () => {
  const [guests, setGuests] = useState<number | null>(2);

  return (
    <>
      <label htmlFor="guests">Guests, from 1 to 12</label>
      <InputGroup>
        <InputNumber id="guests" max={12} min={1} onValueChange={setGuests} value={guests} />
        <InputGroupAddon>
          <InputNumberDecrement />
          <InputNumberIncrement />
        </InputGroupAddon>
      </InputGroup>
    </>
  );
};
```

A list of settings, with the text on one side and the switch on the other. The `<label>` makes the whole row
change the switch, and the ids keep the description out of its name. `jarl-switch-row` is a class of the theme:
without it, lay out the row yourself. Keep the values above anything that unmounts the list, such as a tab:

```tsx
import { useId } from 'react';

import { FieldGroup, FieldLegend } from '@jarl-ui/react/field';
import { Switch } from '@jarl-ui/react/switch';

interface SettingProps {
  checked: boolean;
  description: string;
  onCheckedChange: (checked: boolean) => void;
  title: string;
}

const Setting = ({ checked, description, onCheckedChange, title }: SettingProps) => {
  const titleId = useId();
  const descriptionId = useId();

  return (
    <label className="jarl-switch-row">
      <span>
        <strong id={titleId}>{title}</strong>
        <br />
        <span id={descriptionId}>{description}</span>
      </span>
      <Switch
        aria-describedby={descriptionId}
        aria-labelledby={titleId}
        checked={checked}
        onCheckedChange={onCheckedChange}
      />
    </label>
  );
};

interface EmailSettingsProps {
  mentions: boolean;
  news: boolean;
  onMentionsChange: (checked: boolean) => void;
  onNewsChange: (checked: boolean) => void;
}

export const EmailSettings = (props: EmailSettingsProps) => (
  <FieldGroup>
    <FieldLegend>Email</FieldLegend>
    <Setting
      checked={props.mentions}
      description="When someone mentions you."
      onCheckedChange={props.onMentionsChange}
      title="Mentions"
    />
    <Setting
      checked={props.news}
      description="Once a month."
      onCheckedChange={props.onNewsChange}
      title="News"
    />
  </FieldGroup>
);
```

A confirmation, with the focus on the action that loses nothing:

```tsx
'use client';

import { useRef } from 'react';

import { Button } from '@jarl-ui/react/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@jarl-ui/react/dialog';
import { buttonTheme } from '@jarl-ui/theme';

export const DeleteProject = ({ onDelete }: { onDelete: () => void }) => {
  const cancelRef = useRef<HTMLButtonElement>(null);

  return (
    <Dialog initialFocus={cancelRef} role="alertdialog">
      <DialogTrigger render={<Button>Delete project</Button>} />
      <DialogContent>
        <DialogTitle>Delete the project?</DialogTitle>
        <DialogDescription>This cannot be undone.</DialogDescription>
        <div className="jarl-dialog-footer">
          <DialogClose
            render={
              <Button {...buttonTheme({ variant: 'ghost' })} ref={cancelRef}>
                Cancel
              </Button>
            }
          />
          <DialogClose
            render={
              <Button {...buttonTheme({ color: 'red' })} onClick={onDelete}>
                Delete
              </Button>
            }
          />
        </div>
      </DialogContent>
    </Dialog>
  );
};
```

The same from a list, with one dialog for all the rows. On cancel the focus goes back to the button of the row.
On delete that button is gone, so it goes to the heading. The project stays in state while the dialog closes, so
its name does not disappear before the dialog does:

```tsx
'use client';

import { useRef, useState } from 'react';

import { Button } from '@jarl-ui/react/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@jarl-ui/react/dialog';
import { buttonTheme } from '@jarl-ui/theme';

interface Project {
  id: string;
  name: string;
}

interface ProjectListProps {
  onDelete: (project: Project) => void;
  projects: Project[];
}

export const ProjectList = ({ onDelete, projects }: ProjectListProps) => {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Project | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement>(null);

  return (
    <>
      <h2 ref={headingRef} tabIndex={-1}>
        Projects
      </h2>
      <ul>
        {projects.map((project) => (
          <li key={project.id}>
            {project.name}
            <Button
              aria-label={`Delete ${project.name}`}
              onClick={(event) => {
                returnFocusRef.current = event.currentTarget;
                setSelected(project);
                setOpen(true);
              }}
            >
              Delete
            </Button>
          </li>
        ))}
      </ul>
      <Dialog
        initialFocus={cancelRef}
        onOpenChange={setOpen}
        open={open}
        restoreFocus={returnFocusRef}
        role="alertdialog"
      >
        <DialogContent>
          <DialogTitle>Delete {selected?.name}?</DialogTitle>
          <DialogDescription>This cannot be undone.</DialogDescription>
          <div className="jarl-dialog-footer">
            <DialogClose
              render={
                <Button {...buttonTheme({ variant: 'ghost' })} ref={cancelRef}>
                  Cancel
                </Button>
              }
            />
            <DialogClose
              render={
                <Button
                  {...buttonTheme({ color: 'red' })}
                  onClick={() => {
                    if (selected) {
                      returnFocusRef.current = headingRef.current;
                      onDelete(selected);
                    }
                  }}
                >
                  Delete
                </Button>
              }
            />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
```

An icon-only button, named by its `aria-label` and not by its tooltip:

```tsx
import { Button } from '@jarl-ui/react/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@jarl-ui/react/tooltip';

export const ArchiveButton = ({ onArchive }: { onArchive: () => void }) => (
  <Tooltip>
    <TooltipTrigger
      render={
        <Button aria-label="Archive" onClick={onArchive}>
          <svg aria-hidden="true" height="16" viewBox="0 0 16 16" width="16">
            <path d="M2 3h12v3H2zM3 7h10v6H3z" />
          </svg>
        </Button>
      }
    />
    <TooltipContent>Archive</TooltipContent>
  </Tooltip>
);
```

A menu, which Jarl does not have, built on `useAnchored`. The arrow keys and the roles are yours. If your CSS gives
the menu a `display`, put it in `:popover-open`: anywhere else, it shows the menu while it is closed.

```tsx
'use client';

import { type KeyboardEvent, useId, useRef } from 'react';

import { Button } from '@jarl-ui/react/button';
import { useAnchored } from '@jarl-ui/react/floating';

interface MenuProps {
  actions: { label: string; onSelect: () => void }[];
  label: string;
}

export const Menu = ({ actions, label }: MenuProps) => {
  const id = useId();
  const triggerId = useId();
  const menuRef = useRef<HTMLElement>(null);
  const { getFloatingProps, getTriggerProps, open, setOpen } = useAnchored({
    closeOnFocusOut: true,
    id,
    initialFocus: 'first',
    openOn: 'click',
    placement: 'bottom-start',
  });

  const moveFocus = (event: KeyboardEvent<HTMLElement>) => {
    const items = [
      ...(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []),
    ];
    const index = items.findIndex((item) => item === document.activeElement);
    const targets: Record<string, number> = {
      ArrowDown: (index + 1) % items.length,
      // The menu itself has the focus after a press on its padding: `index` is -1.
      ArrowUp: Math.max(index, 0) - 1,
      End: -1,
      Home: 0,
    };
    const target = targets[event.key];

    if (target !== undefined) {
      event.preventDefault();
      items.at(target)?.focus();
    }
  };

  return (
    <>
      <Button
        aria-controls={id}
        aria-expanded={open}
        aria-haspopup="menu"
        id={triggerId}
        {...getTriggerProps()}
      >
        {label}
      </Button>
      <div
        aria-labelledby={triggerId}
        role="menu"
        {...getFloatingProps({ onKeyDown: moveFocus, ref: menuRef })}
      >
        {actions.map((action) => (
          <button
            key={action.label}
            onClick={() => {
              setOpen(false);
              action.onSelect();
            }}
            role="menuitem"
            tabIndex={-1}
            type="button"
          >
            {action.label}
          </button>
        ))}
      </div>
    </>
  );
};
```

## What Jarl leaves to you

Check these before you finish:

- Every field has a label, and every icon-only button an `aria-label`.
- An `invalid` field has an error in text, in a `FieldError` or linked with `aria-describedby`.
- A dialog has a `DialogTitle`, or an `aria-label` on `DialogContent`, and a visible way to close it. With
  `role="alertdialog"` it also has a `DialogDescription`.
- After a dialog closes, or a form and a message replace each other, the focus is on something that is still there.
- Every state of what you build shows in forced colors.
- Nothing essential is only in a tooltip: it does not open on touch screens.
- A group of checkboxes or switches is in a `FieldGroup` with a `FieldLegend`, or in a `<fieldset>` with a `<legend>`.
- A button that is disabled while it has the focus also has `focusable`, or the focus is lost.
- A menu, a list of options or a popover built on `useAnchored` has the roles and the arrow keys it needs: the
  hook opens, places and closes it, and handles the focus, but not the movement between items.
