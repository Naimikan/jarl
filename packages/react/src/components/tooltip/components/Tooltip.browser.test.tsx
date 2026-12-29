import { render } from '@testing-library/react';
import { type ComponentPropsWithRef, useId, useLayoutEffect, useState } from 'react';
import { beforeEach, describe, expect, inject, it, onTestFinished, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { centerOf, HAS_TOUCH, pressAt, settle, tapAt } from '@/__tests__/input.test-utils';
import { Button } from '@/components/button';
import { Checkbox } from '@/components/checkbox';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/dialog';
import { Input } from '@/components/input';
import { InputNumber } from '@/components/input-number';
import { Radio, RadioGroup } from '@/components/radio';
import { Switch } from '@/components/switch';
import { Textarea } from '@/components/textarea';
import { useAnchored } from '@/utilities/floating';

import { Tooltip } from './Tooltip';
import { TooltipContent } from './TooltipContent';
import { TooltipTrigger } from './TooltipTrigger';
import type { TooltipProps } from '../types/Tooltip.types';

const button = (name: string) => page.getByRole('button', { name, exact: true }).element();
const tooltip = (text: string) => page.getByText(text, { exact: true }).element();
const isShown = (text: string) => tooltip(text).matches(':popover-open');
const expectShown = (text: string) => vi.waitFor(() => expect(isShown(text)).toBe(true));
const expectHidden = (text: string) => vi.waitFor(() => expect(isShown(text)).toBe(false));
const moveTo = (element: Element) => userEvent.pointer({ coords: centerOf(element) });

const tab = async (from: string, to: string) => {
  (button(from) as HTMLElement).focus();
  await userEvent.keyboard('{Tab}');

  // Safari leaves buttons out of the Tab order by default.
  if (document.activeElement !== button(to)) {
    (button(to) as HTMLElement).focus();
  }
};

/** The styles of `@jarl-ui/theme`, without its colors. */
const ThemeStyles = () => <style>{inject('themeStyles').tooltip}</style>;

const NO_ANCHOR_POSITIONING = '@supports not (position-area: top)';

/** Every browser of the tests has anchor positioning. This makes them place the message as one without it. */
const OldBrowserStyles = () => (
  <style>
    {inject('themeStyles').tooltip?.replace(NO_ANCHOR_POSITIONING, '@supports (display: block)')}
    {'[popover] { position-area: none !important; }'}
  </style>
);

const Example = () => (
  <div style={{ padding: 100 }}>
    <button type="button">Before</button>
    <Tooltip delay={0}>
      <TooltipTrigger>Archive</TooltipTrigger>
      <TooltipContent style={{ margin: 8 }}>For 30 days</TooltipContent>
    </Tooltip>
    <button type="button">After</button>
  </div>
);

const Both = () => {
  const popover = useAnchored({ openOn: 'click' });

  return (
    <div style={{ left: 300, position: 'fixed', top: 200 }}>
      <Tooltip delay={0}>
        <TooltipTrigger render={<button type="button" {...popover.getTriggerProps()} />}>
          Share
        </TooltipTrigger>
        <TooltipContent>With a link</TooltipContent>
      </Tooltip>
      <div {...popover.getFloatingProps({ style: { margin: 0 } })}>Panel</div>
    </div>
  );
};

/** Its trigger is another element after each press. */
const Replaced = () => {
  const [on, setOn] = useState(false);

  return (
    <div style={{ padding: 100 }}>
      <button type="button">Before</button>
      <Tooltip delay={0}>
        <TooltipTrigger key={String(on)} onClick={() => setOn(!on)}>
          Mute
        </TooltipTrigger>
        <TooltipContent style={{ margin: 8 }}>For everyone</TooltipContent>
      </Tooltip>
    </div>
  );
};

const Field = (props: Pick<TooltipProps, 'onOpenChange'>) => (
  <div style={{ padding: 100 }}>
    <label htmlFor="name">Name</label>
    <Tooltip {...props}>
      <TooltipTrigger render={<input id="name" />} />
      <TooltipContent>As in your passport</TooltipContent>
    </Tooltip>
    <input aria-label="Email" />
  </div>
);

/** Its trigger leaves while the form is there, and gets the focus when it comes back. */
const Editable = () => {
  const [step, setStep] = useState<'done' | 'edit' | 'start'>('start');

  return (
    <Tooltip>
      {step === 'edit' ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setStep('done');
          }}
        >
          <input aria-label="Name" ref={(element) => element?.focus()} />
        </form>
      ) : (
        <TooltipTrigger
          onClick={() => setStep('edit')}
          ref={(element) => {
            if (step === 'done') {
              element?.focus();
            }
          }}
        >
          Edit
        </TooltipTrigger>
      )}
      <TooltipContent>Its name</TooltipContent>
    </Tooltip>
  );
};

/** A field that takes the focus itself, before the hook has its element. */
const SelfFocused = (props: ComponentPropsWithRef<'input'>) => {
  const id = useId();

  useLayoutEffect(() => document.getElementById(id)?.focus(), [id]);

  return <input aria-label="Name" {...props} id={id} />;
};

/** The tooltip is around the dialog, and its trigger is only there while the dialog is open. */
const TriggerInDialog = (props: Pick<TooltipProps, 'onOpenChange'>) => {
  const [open, setOpen] = useState(false);

  return (
    <Tooltip {...props}>
      <Dialog onOpenChange={setOpen} open={open}>
        <DialogTrigger>Edit</DialogTrigger>
        <DialogContent aria-label="Project">
          {open && <TooltipTrigger render={<input aria-label="Name" />} />}
          <TooltipContent>As in your passport</TooltipContent>
        </DialogContent>
      </Dialog>
    </Tooltip>
  );
};

interface FieldDialogProps extends Pick<TooltipProps, 'onOpenChange'> {
  /** Whether the content is rendered only while the dialog is open. */
  lazy: boolean;
}

const FieldDialog = ({ lazy, ...props }: FieldDialogProps) => {
  const [open, setOpen] = useState(false);

  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogTrigger>Edit</DialogTrigger>
      <DialogContent aria-label="Project">{(open || !lazy) && <Field {...props} />}</DialogContent>
    </Dialog>
  );
};

const NativeRadio = ({ children, ...props }: ComponentPropsWithRef<'input'>) => (
  <label>
    <input {...props} name="plan" type="radio" />
    {children}
  </label>
);

/** Each option has a tooltip. */
const Options = ({ native = false }: { native?: boolean }) => {
  const Option = native ? NativeRadio : Radio;

  return (
    <div style={{ padding: 100 }}>
      <RadioGroup aria-label="Plan" name="plan">
        {['Free', 'Pro', 'Team'].map((name) => (
          <Tooltip delay={0} key={name}>
            <TooltipTrigger
              render={
                <Option
                  value={name}
                  {...(name === 'Team' && !native ? { disabled: true, focusable: true } : {})}
                >
                  {name}
                </Option>
              }
            />
            <TooltipContent style={{ margin: 8 }}>{`About ${name}`}</TooltipContent>
          </Tooltip>
        ))}
      </RadioGroup>
    </div>
  );
};

const radio = (name: string) =>
  page.getByRole('radio', { name, exact: true }).element() as HTMLInputElement;

const field = () => page.getByRole('textbox', { name: 'Name', exact: true }).element();

const focusFirstField = async (openDialog: () => Promise<void>) => {
  await openDialog();
  await vi.waitFor(() => expect(field()).toHaveFocus());
  await settle();
};

describe('Tooltip in a browser', () => {
  beforeEach(() => userEvent.pointer({ coords: { x: 1, y: 1 } }));

  it('stays while the pointer goes from the trigger to the message', async () => {
    render(<Example />);

    await moveTo(button('Archive'));
    await expectShown('For 30 days');
    await moveTo(tooltip('For 30 days'));
    await settle();
    expect(isShown('For 30 days')).toBe(true);

    await moveTo(button('Before'));
    await expectHidden('For 30 days');
  });

  it('does not stay open after a click, with the focus still on the trigger', async () => {
    render(<Example />);

    await moveTo(button('Archive'));
    await expectShown('For 30 days');
    await pressAt(centerOf(button('Archive')));
    await expectHidden('For 30 days');
    await settle();
    expect(isShown('For 30 days')).toBe(false);

    await moveTo(button('Before'));
    await settle();
    expect(isShown('For 30 days')).toBe(false);
  });

  it('opens on Tab and closes on the next one', async () => {
    render(<Example />);

    (button('Before') as HTMLElement).focus();
    await userEvent.keyboard('{Tab}');

    // Safari leaves buttons out of the Tab order by default.
    if (document.activeElement === button('Archive')) {
      await expectShown('For 30 days');
      await userEvent.keyboard('{Tab}');
      await expectHidden('For 30 days');
    }
  });

  it.runIf(HAS_TOUCH)('does not open on a tap', async () => {
    render(<Example />);

    await tapAt(centerOf(button('Archive')));
    await settle();

    expect(isShown('For 30 days')).toBe(false);
  });

  it('says why a disabled but focusable button is disabled', async () => {
    render(
      <div style={{ padding: 100 }}>
        <Tooltip delay={0}>
          <TooltipTrigger render={<Button disabled focusable />}>Publish</TooltipTrigger>
          <TooltipContent>The title is missing</TooltipContent>
        </Tooltip>
      </div>,
    );

    await moveTo(button('Publish'));
    await expectShown('The title is missing');
    // Nothing was pressed, so the reason stays.
    await pressAt(centerOf(button('Publish')));
    await settle();
    expect(isShown('The title is missing')).toBe(true);
  });

  it.each([
    ['Checkbox', <Checkbox aria-label="It" disabled focusable key="c" />],
    ['Switch', <Switch aria-label="It" disabled focusable key="s" />],
    ['Radio', <Radio aria-label="It" disabled focusable key="r" value="a" />],
    ['Input', <Input aria-label="It" disabled focusable key="i" />],
    ['Textarea', <Textarea aria-label="It" disabled focusable key="t" />],
    ['InputNumber', <InputNumber aria-label="It" disabled focusable key="n" />],
  ])('says why a disabled but focusable %s is disabled', async (_, control) => {
    render(
      <div style={{ padding: 100 }}>
        <Tooltip delay={0}>
          <TooltipTrigger render={control} />
          <TooltipContent>Not in your plan</TooltipContent>
        </Tooltip>
      </div>,
    );
    const element = page.getByLabelText('It').element();

    await userEvent.tab();
    expect(document.activeElement).toBe(element);
    await expectShown('Not in your plan');
    await userEvent.keyboard('{Escape}');
    await expectHidden('Not in your plan');

    (element as HTMLElement).blur();
    await moveTo(element);
    await expectShown('Not in your plan');
    await pressAt(centerOf(element));
    await settle();
    expect(isShown('Not in your plan')).toBe(true);
  });

  it('closes on Escape before the dialog it is in', async () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Settings</DialogTitle>
          <Tooltip delay={0}>
            <TooltipTrigger>Archive</TooltipTrigger>
            <TooltipContent>For 30 days</TooltipContent>
          </Tooltip>
        </DialogContent>
      </Dialog>,
    );

    const dialog = page.getByRole('dialog', { includeHidden: true }).element();

    await moveTo(button('Archive'));
    await expectShown('For 30 days');
    await userEvent.keyboard('{Escape}');
    await expectHidden('For 30 days');
    expect(dialog.matches(':popover-open')).toBe(true);

    await userEvent.keyboard('{Escape}');
    await vi.waitFor(() => expect(dialog.matches(':popover-open')).toBe(false));
  });

  it('closes when its button opens a dialog', async () => {
    render(
      <Dialog>
        <Tooltip delay={0}>
          <TooltipTrigger render={<DialogTrigger />}>Edit</TooltipTrigger>
          <TooltipContent>Name and description</TooltipContent>
        </Tooltip>
        <DialogContent aria-label="Project">
          <button type="button">Save</button>
        </DialogContent>
      </Dialog>,
    );

    await moveTo(button('Edit'));
    await expectShown('Name and description');
    await pressAt(centerOf(button('Edit')));

    await vi.waitFor(() => expect(button('Save')).toHaveFocus());
    await expectHidden('Name and description');
  });

  it.each(['left', 'right'] as const)(
    'does not cover its trigger when it fits on neither side (%s)',
    async (placement) => {
      render(
        <div style={{ left: 380, position: 'fixed', top: 200 }}>
          <Tooltip delay={0} placement={placement}>
            <TooltipTrigger>Archive</TooltipTrigger>
            <TooltipContent style={{ margin: 8, width: 600 }}>For 30 days</TooltipContent>
          </Tooltip>
        </div>,
      );

      await moveTo(button('Archive'));
      await expectShown('For 30 days');

      const message = tooltip('For 30 days').getBoundingClientRect();
      const box = button('Archive').getBoundingClientRect();

      expect(message.bottom <= box.top || message.top >= box.bottom).toBe(true);
    },
  );

  it('does not open for a press on a field, whose focus always shows', async () => {
    const onOpenChange = vi.fn();

    render(
      <div style={{ padding: 100 }}>
        <Tooltip onOpenChange={onOpenChange}>
          <TooltipTrigger render={<input aria-label="Name" />} />
          <TooltipContent>As in your passport</TooltipContent>
        </Tooltip>
      </div>,
    );

    const field = page.getByRole('textbox').element();

    await (HAS_TOUCH ? tapAt(centerOf(field)) : pressAt(centerOf(field)));
    await vi.waitFor(() => expect(field).toHaveFocus());
    await settle();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('does not open over a dialog that a quick click opened', async () => {
    const onOpenChange = vi.fn();

    render(
      <Dialog>
        <Tooltip onOpenChange={onOpenChange}>
          <TooltipTrigger render={<DialogTrigger />}>Edit</TooltipTrigger>
          <TooltipContent>Name and description</TooltipContent>
        </Tooltip>
        <DialogContent aria-label="Project">
          <button type="button">Save</button>
        </DialogContent>
      </Dialog>,
    );

    await pressAt(centerOf(button('Edit')));
    await vi.waitFor(() => expect(button('Save')).toHaveFocus());
    await settle();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('leaves the focus alone on a press in a browser that does not focus buttons', async () => {
    render(
      <div style={{ padding: 100 }}>
        <input aria-label="Name" />
        <Tooltip delay={0}>
          <TooltipTrigger onMouseDown={(event) => event.preventDefault()}>Archive</TooltipTrigger>
          <TooltipContent style={{ margin: 8 }}>For 30 days</TooltipContent>
        </Tooltip>
      </div>,
    );

    const field = page.getByRole('textbox').element() as HTMLElement;

    field.focus();
    await moveTo(button('Archive'));
    await expectShown('For 30 days');
    // As Safari does: the press takes the focus from the field and gives it to nothing.
    button('Archive').addEventListener('mousedown', () => field.blur());
    await pressAt(centerOf(button('Archive')));
    await expectHidden('For 30 days');
    expect(field).not.toHaveFocus();
  });

  it('shares its button with a popover of useAnchored, in render', async () => {
    render(<Both />);
    await pressAt(centerOf(button('Share')));
    await expectShown('Panel');

    const { bottom } = button('Share').getBoundingClientRect();

    expect(tooltip('Panel').getBoundingClientRect().top).toBeCloseTo(bottom, 0);
  });

  it('stays when the pointer leaves a trigger that took the focus as it was rendered', async () => {
    await userEvent.keyboard('{Shift}');
    render(
      <div style={{ padding: 100 }}>
        <Tooltip delay={0}>
          <TooltipTrigger render={<SelfFocused />} />
          <TooltipContent style={{ margin: 8 }}>As in your passport</TooltipContent>
        </Tooltip>
      </div>,
    );
    await expectShown('As in your passport');

    await moveTo(field());
    await userEvent.pointer({ coords: { x: 700, y: 500 } });
    await settle();
    expect(isShown('As in your passport')).toBe(true);
  });

  describe('on the radios of a group', () => {
    it.each([
      ['Radio', false],
      ['a native radio', true],
    ])('opens on the one the arrow keys reach, and stays (%s)', async (_name, native) => {
      render(<Options native={native} />);
      await userEvent.tab();
      await expectShown('About Free');

      await userEvent.keyboard('{ArrowDown}');
      expect(radio('Pro')).toHaveFocus();
      expect(radio('Pro')).toBeChecked();
      await expectShown('About Pro');
      await expectHidden('About Free');
      await settle();
      expect(isShown('About Pro')).toBe(true);

      await userEvent.keyboard('{ArrowUp}');
      await expectShown('About Free');
      await expectHidden('About Pro');
    });

    it('says why the one the arrow keys reach is disabled', async () => {
      render(<Options />);
      await userEvent.tab();
      await userEvent.keyboard('{ArrowDown}');
      await userEvent.keyboard('{ArrowDown}');
      expect(radio('Team')).toHaveFocus();
      expect(radio('Team')).not.toBeChecked();
      await expectShown('About Team');
      await settle();
      expect(isShown('About Team')).toBe(true);
    });

    it('closes on Space, on a press and on a click with no key', async () => {
      render(<Options />);
      await userEvent.tab();
      await expectShown('About Free');
      await userEvent.keyboard('[Space]');
      expect(radio('Free')).toBeChecked();
      await expectHidden('About Free');

      await userEvent.keyboard('{ArrowDown}');
      await expectShown('About Pro');
      await pressAt(centerOf(radio('Pro')));
      await expectHidden('About Pro');

      // As a screen reader clicks it, after the arrow key.
      await userEvent.keyboard('{ArrowUp}');
      await expectShown('About Free');
      radio('Free').click();
      await expectHidden('About Free');
    });

    it('closes on a click with no key after the window took the end of the arrow key', async () => {
      render(<Options />);
      await userEvent.tab();
      await userEvent.keyboard('{ArrowDown>}');
      await expectShown('About Pro');
      window.dispatchEvent(new FocusEvent('blur'));
      radio('Pro').click();
      await expectHidden('About Pro');
      await userEvent.keyboard('{/ArrowDown}');
    });

    it('does not open for a press', async () => {
      render(<Options />);
      await userEvent.tab();
      await userEvent.keyboard('{ArrowDown}');
      await expectShown('About Pro');
      await (HAS_TOUCH ? tapAt(centerOf(radio('Free'))) : pressAt(centerOf(radio('Free'))));
      await vi.waitFor(() => expect(radio('Free')).toBeChecked());
      await settle();
      expect(isShown('About Free')).toBe(false);
    });
  });

  it('closes when an arrow key clicks the button that already had the focus', async () => {
    render(
      <div style={{ padding: 100 }}>
        <button type="button">Before</button>
        <Tooltip>
          <TooltipTrigger
            onKeyDown={(event) => event.key === 'ArrowDown' && event.currentTarget.click()}
          >
            Actions
          </TooltipTrigger>
          <TooltipContent style={{ margin: 8 }}>For this project</TooltipContent>
        </Tooltip>
      </div>,
    );
    await tab('Before', 'Actions');
    await expectShown('For this project');
    await userEvent.keyboard('{ArrowDown}');
    await expectHidden('For this project');
  });

  describe('a trigger replaced by another element', () => {
    it('opens for the new one after a press with the keyboard', async () => {
      render(<Replaced />);
      await tab('Before', 'Mute');
      await expectShown('For everyone');
      await userEvent.keyboard('{Enter}');
      await expectHidden('For everyone');

      await moveTo(button('Mute'));
      await expectShown('For everyone');
    });

    it('opens for the new one after a click and a pointer that leaves in one jump', async () => {
      render(<Replaced />);
      await moveTo(button('Mute'));
      await expectShown('For everyone');
      await pressAt(centerOf(button('Mute')));
      await userEvent.pointer({ coords: { x: 700, y: 500 } });
      await expectHidden('For everyone');

      await moveTo(button('Mute'));
      await expectShown('For everyone');
    });

    // As with the same element.
    it('stays closed after a click while the pointer is still there', async () => {
      render(<Replaced />);
      await moveTo(button('Mute'));
      await expectShown('For everyone');

      const { x, y } = centerOf(button('Mute'));

      await pressAt({ x, y });
      await expectHidden('For everyone');
      await settle();
      await userEvent.pointer({ coords: { x: x + 2, y } });
      await settle();
      expect(isShown('For everyone')).toBe(false);
    });

    it('closes when the pointer leaves the new one', async () => {
      const example = (key: string) => (
        <div style={{ padding: 100 }}>
          <Tooltip delay={0}>
            <TooltipTrigger key={key}>Mute</TooltipTrigger>
            <TooltipContent style={{ margin: 8 }}>For everyone</TooltipContent>
          </Tooltip>
        </div>
      );
      const { rerender } = render(example('a'));

      await moveTo(button('Mute'));
      await expectShown('For everyone');
      rerender(example('b'));
      await settle();
      expect(isShown('For everyone')).toBe(true);

      await userEvent.pointer({ coords: { x: 700, y: 500 } });
      await expectHidden('For everyone');
    });

    it('closes when the focus was on the old one', async () => {
      const example = (key: string) => (
        <div style={{ padding: 100 }}>
          <button type="button">Before</button>
          <Tooltip>
            <TooltipTrigger key={key}>Mute</TooltipTrigger>
            <TooltipContent style={{ margin: 8 }}>For everyone</TooltipContent>
          </Tooltip>
        </div>
      );
      const { rerender } = render(example('a'));

      await tab('Before', 'Mute');
      await expectShown('For everyone');
      rerender(example('b'));
      await expectHidden('For everyone');
    });
  });

  describe('the focus of a press somewhere else', () => {
    it('does not open it from the label of its field', async () => {
      const onOpenChange = vi.fn();

      render(<Field onOpenChange={onOpenChange} />);

      const label = page.getByText('Name', { exact: true }).element();

      await pressAt(centerOf(label));
      await vi.waitFor(() => expect(field()).toHaveFocus());
      await settle();
      expect(onOpenChange).not.toHaveBeenCalled();

      // The next focus comes from the keyboard.
      await userEvent.keyboard('{Tab}');
      await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
      await vi.waitFor(() => expect(field()).toHaveFocus());
      await expectShown('As in your passport');
    });

    it.each([
      ['always rendered', false],
      ['rendered while open', true],
    ])('does not open it in a dialog opened with the mouse, %s', async (_name, lazy) => {
      const onOpenChange = vi.fn();

      render(<FieldDialog lazy={lazy} onOpenChange={onOpenChange} />);
      await focusFirstField(() => pressAt(centerOf(button('Edit'))));
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it.runIf(HAS_TOUCH)('does not open it in a dialog opened with a tap', async () => {
      const onOpenChange = vi.fn();

      render(<FieldDialog lazy onOpenChange={onOpenChange} />);
      await focusFirstField(() => tapAt(centerOf(button('Edit'))));
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it('does not open it on a trigger that the press renders, and does with the keyboard', async () => {
      const onOpenChange = vi.fn();

      render(<TriggerInDialog onOpenChange={onOpenChange} />);
      await focusFirstField(() => pressAt(centerOf(button('Edit'))));
      expect(onOpenChange).not.toHaveBeenCalled();

      await userEvent.keyboard('{Escape}');
      await vi.waitFor(() => expect(button('Edit')).toHaveFocus());
      await focusFirstField(() => userEvent.keyboard('{Enter}'));
      await expectShown('As in your passport');
    });

    it('opens it on a trigger that comes back after a click and then a key', async () => {
      render(<Editable />);
      await pressAt(centerOf(button('Edit')));
      await vi.waitFor(() => expect(field()).toHaveFocus());
      // With the pointer still where the press was, it stays closed.
      await userEvent.pointer({ coords: { x: 700, y: 500 } });
      await userEvent.keyboard('{Enter}');
      await vi.waitFor(() => expect(button('Edit')).toHaveFocus());
      await expectShown('Its name');
    });

    // As a screen reader moves it, which keeps the keys for itself.
    it('opens it for a focus with no key, a while after a press', async () => {
      render(<Field />);
      await pressAt({ x: 700, y: 500 });
      await new Promise((resolve) => setTimeout(resolve, 1100));
      (field() as HTMLElement).focus();
      await expectShown('As in your passport');
    });

    it('opens it in a dialog opened with the keyboard', async () => {
      render(<FieldDialog lazy />);
      (button('Edit') as HTMLElement).focus();
      await focusFirstField(() => userEvent.keyboard('{Enter}'));
      await expectShown('As in your passport');
    });
  });

  describe('with the theme', () => {
    it.each([
      [300, 16, true],
      [300, 16, false],
      [320, 16, true],
      [375, 20, true],
    ])(
      'does not cover its trigger in a window of %ipx with a root font of %ipx (arrow: %s)',
      async (width, fontSize, arrow) => {
        const { innerHeight, innerWidth } = window;

        await page.viewport(width, 600);
        document.documentElement.style.fontSize = `${fontSize}px`;
        // A page that scrolls: `100vw` includes a scrollbar that takes room.
        document.body.style.minHeight = '2000px';
        onTestFinished(async () => {
          document.documentElement.style.fontSize = '';
          document.body.style.minHeight = '';
          await page.viewport(innerWidth, innerHeight);
        });

        const text =
          'Archived projects leave the list and stop sending notifications to everyone who follows them for now';

        render(
          <div style={{ left: 8, position: 'fixed', top: 8 }}>
            <ThemeStyles />
            <Tooltip>
              <TooltipTrigger>Archive</TooltipTrigger>
              <TooltipContent data-arrow={arrow}>{text}</TooltipContent>
            </Tooltip>
          </div>,
        );

        await userEvent.keyboard('{Shift}');
        (button('Archive') as HTMLElement).focus();
        await expectShown(text);

        expect(tooltip(text).getBoundingClientRect().top).toBeGreaterThanOrEqual(
          button('Archive').getBoundingClientRect().bottom,
        );
      },
    );

    // Firefox 162 moves the message to the corner of the window when an inset of the arrow changes.
    it.each(['top', 'right', 'bottom', 'left'] as const)(
      'stays next to its trigger once the arrow is placed (%s)',
      async (placement) => {
        render(
          <p style={{ left: 300, margin: 0, position: 'fixed', top: 200 }}>
            <ThemeStyles />
            Read the{' '}
            <Tooltip delay={0} placement={placement}>
              <TooltipTrigger render={<a href="#guide">guide</a>} />
              <TooltipContent data-arrow>Opens in English</TooltipContent>
            </Tooltip>{' '}
            first.
          </p>,
        );

        const link = page.getByRole('link').element();

        await moveTo(link);
        await expectShown('Opens in English');
        await settle();

        const message = tooltip('Opens in English');
        const box = message.getBoundingClientRect();
        const around = link.getBoundingClientRect();
        const arrow = getComputedStyle(message, '::before');
        const isVertical = placement === 'top' || placement === 'bottom';
        const gap = {
          bottom: box.top - around.bottom,
          left: around.left - box.right,
          right: box.left - around.right,
          top: around.top - box.bottom,
        }[placement];

        expect(gap).toBeGreaterThan(0);
        expect(gap).toBeLessThan(20);

        // The arrow points at the center of the trigger.
        const start = isVertical
          ? box.left + Number.parseFloat(arrow.left) + Number.parseFloat(arrow.marginLeft)
          : box.top + Number.parseFloat(arrow.top) + Number.parseFloat(arrow.marginTop);
        const center = start + Number.parseFloat(arrow.width) / 2;

        expect(
          Math.abs(
            center - (isVertical ? around.left + around.width / 2 : around.top + around.height / 2),
          ),
        ).toBeLessThan(2);
      },
    );

    describe('without anchor positioning', () => {
      const longText =
        'Archived projects leave the list and stop sending notifications to everyone who follows them for now';

      it.each([
        ['the top left corner', { left: 4, top: 4 }],
        ['the top right corner', { right: 4, top: 4 }],
        ['the middle', { left: 380, top: 280 }],
        ['the bottom left corner', { bottom: 4, left: 4 }],
        ['the bottom right corner', { bottom: 4, right: 4 }],
      ])('puts the message next to a trigger in %s', async (_, position) => {
        expect(inject('themeStyles').tooltip).toContain(NO_ANCHOR_POSITIONING);

        render(
          <div style={{ position: 'fixed', ...position }}>
            <OldBrowserStyles />
            <Tooltip delay={0} placement="right">
              <TooltipTrigger style={{ blockSize: 40 }}>Archive</TooltipTrigger>
              <TooltipContent data-arrow>{longText}</TooltipContent>
            </Tooltip>
          </div>,
        );

        const trigger = button('Archive');

        await moveTo(trigger);
        await expectShown(longText);
        await settle();

        const message = tooltip(longText);
        const box = message.getBoundingClientRect();
        const around = trigger.getBoundingClientRect();
        const gap = box.top > around.top ? box.top - around.bottom : around.top - box.bottom;

        expect(gap).toBeGreaterThan(4);
        expect(gap).toBeLessThan(12);
        // Whole, and over or under the center of the trigger, where the pointer goes straight to it.
        expect(box.top).toBeGreaterThanOrEqual(0);
        expect(box.bottom).toBeLessThanOrEqual(window.innerHeight);
        expect(box.left).toBeGreaterThanOrEqual(0);
        expect(box.right).toBeLessThanOrEqual(window.innerWidth);
        expect(box.left).toBeLessThan(centerOf(trigger).x);
        expect(box.right).toBeGreaterThan(centerOf(trigger).x);
        // It would point at nothing.
        expect(getComputedStyle(message, '::before').display).toBe('none');
        // It would cross the window.
        expect(getComputedStyle(message).transitionProperty).toBe('opacity');
      });

      it('stays while the pointer goes slowly to the message', async () => {
        render(
          <div style={{ left: 380, position: 'fixed', top: 280 }}>
            <OldBrowserStyles />
            <Tooltip delay={0}>
              <TooltipTrigger style={{ blockSize: 40 }}>Archive</TooltipTrigger>
              <TooltipContent>For 30 days</TooltipContent>
            </Tooltip>
          </div>,
        );

        await moveTo(button('Archive'));
        await expectShown('For 30 days');
        await settle();

        const { bottom } = tooltip('For 30 days').getBoundingClientRect();
        const { x } = centerOf(button('Archive'));

        await userEvent.pointer({ coords: { x, y: bottom + 4 } });
        await settle();
        expect(isShown('For 30 days')).toBe(true);

        await moveTo(tooltip('For 30 days'));
        await settle();
        expect(isShown('For 30 days')).toBe(true);
      });

      it('keeps in the window a message with no room over the trigger or under it', async () => {
        const { innerHeight, innerWidth } = window;

        await page.viewport(320, 600);
        document.documentElement.style.fontSize = '32px';
        onTestFinished(async () => {
          document.documentElement.style.fontSize = '';
          await page.viewport(innerWidth, innerHeight);
        });

        render(
          <div style={{ left: 100, position: 'fixed', top: 280 }}>
            <OldBrowserStyles />
            <Tooltip delay={0}>
              <TooltipTrigger>Archive</TooltipTrigger>
              <TooltipContent>{longText}</TooltipContent>
            </Tooltip>
          </div>,
        );

        await moveTo(button('Archive'));
        await expectShown(longText);
        await settle();

        const { bottom, top } = tooltip(longText).getBoundingClientRect();

        expect(top).toBeGreaterThanOrEqual(0);
        expect(bottom).toBeLessThanOrEqual(window.innerHeight);
      });

      // The room under the message is the one of a button: a pointer needs more time over a shorter trigger.
      it('stays with a longer delay while the pointer leaves a short trigger', async () => {
        render(
          <div style={{ left: 380, position: 'fixed', top: 280 }}>
            <OldBrowserStyles />
            <Tooltip delay={{ close: 500, open: 0 }}>
              <TooltipTrigger style={{ blockSize: 16, border: 0, fontSize: 12, padding: 0 }}>
                Archive
              </TooltipTrigger>
              <TooltipContent>For 30 days</TooltipContent>
            </Tooltip>
          </div>,
        );

        await moveTo(button('Archive'));
        await expectShown('For 30 days');
        await settle();

        const { top } = button('Archive').getBoundingClientRect();

        await userEvent.pointer({ coords: { x: centerOf(button('Archive')).x, y: top - 4 } });
        await settle();
        await moveTo(tooltip('For 30 days'));
        await new Promise((resolve) => setTimeout(resolve, 700));
        expect(isShown('For 30 days')).toBe(true);
      });

      it('does not move an element that only has the class', () => {
        render(
          <div style={{ left: 100, position: 'fixed', top: 100 }}>
            <OldBrowserStyles />
            <div className="jarl-tooltip">For 30 days</div>
          </div>,
        );

        expect(tooltip('For 30 days').getBoundingClientRect().left).toBeLessThan(120);
        expect(tooltip('For 30 days').getBoundingClientRect().top).toBeGreaterThan(90);
      });
    });
  });
});
