import { act, render } from '@testing-library/react';
import { type AriaAttributes, type ReactNode, Suspense, use } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { describe, expect, inject, it, onTestFinished } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { Checkbox, useCheckbox } from '@/components/checkbox';
import { Dialog, DialogContent } from '@/components/dialog';
import { Input, InputGroup, InputGroupAddon } from '@/components/input';
import { InputNumber, InputNumberIncrement } from '@/components/input-number';
import { RadioGroup } from '@/components/radio';
import { Switch, SwitchControl, SwitchThumb, useSwitch } from '@/components/switch';

import { useField } from '../hooks/useField';
import { Field } from './Field';
import { FieldDescription } from './FieldDescription';
import { FieldError } from './FieldError';
import { FieldGroup } from './FieldGroup';
import { FieldLabel } from './FieldLabel';
import { FieldLegend } from './FieldLegend';

const DISABLED = 'rgb(1, 2, 3)';

const Themed = ({ children }: { children: ReactNode }) => (
  <>
    <style>{`${Object.values(inject('themeStyles')).join('')}
      :root { --jarl-color-text-disabled: ${DISABLED}; }`}</style>
    {children}
  </>
);

const labelOf = (text: string) => page.getByText(text, { exact: true }).element();
const hasMark = (text: string) =>
  getComputedStyle(labelOf(text), '::after').content.startsWith('"*"');
const looksDisabled = (text: string) => getComputedStyle(labelOf(text)).color === DISABLED;

const Email = ({ error }: { error?: string }) => (
  <Field data-testid="field">
    <FieldLabel>Email</FieldLabel>
    <Input invalid={error !== undefined} required />
    <FieldDescription>For the invoice.</FieldDescription>
    <FieldError>{error}</FieldError>
  </Field>
);

const OwnCheckbox = (props: AriaAttributes) => (
  <span
    className="jarl-checkbox"
    {...useCheckbox({ ...props, 'aria-label': 'Accept', nativeInput: false })}
  />
);

const OwnRow = (props: AriaAttributes) => {
  const switchProps = useSwitch({ ...props, nativeInput: false });

  return (
    <div className="jarl-switch-row" {...switchProps}>
      <span>Accept</span>
      <span aria-hidden="true" className="jarl-switch" data-state={switchProps['data-state']} />
    </div>
  );
};

const Slider = (props: AriaAttributes) => <div {...useField(props)} />;

const LateInput = ({
  id,
  until,
}: {
  id?: string | undefined;
  until: Promise<void> | undefined;
}) => {
  if (until) {
    use(until);
  }

  return <Input id={id} />;
};

describe('Field in a browser', () => {
  it('gives the control its name and its description', async () => {
    const { rerender } = render(<Email />);
    const input = page.getByRole('textbox', { name: 'Email', exact: true });

    await expect.element(input).toHaveAccessibleDescription('For the invoice.');
    rerender(<Email error="Not valid." />);
    await expect.element(input).toHaveAccessibleDescription('For the invoice. Not valid.');
  });

  it('focuses the control when its label is pressed', async () => {
    render(<Email />);
    await userEvent.click(labelOf('Email'));

    expect(page.getByRole('textbox').element()).toHaveFocus();
  });

  // With no theme: the locators of Vitest take its asterisk, which has no alternative text, as part of the name.
  it('is linked in the HTML of the server, and hydrates it', async () => {
    const container = document.createElement('div');
    document.body.append(container);
    onTestFinished(() => container.remove());
    container.innerHTML = renderToString(<Email />);
    const input = page.getByRole('textbox', { name: 'Email', exact: true });

    await expect.element(input).toHaveAccessibleDescription('For the invoice.');

    const element = input.element();
    // A mismatch is a console error, which fails the test.
    const root = await act(async () => hydrateRoot(container, <Email />));

    expect(input.element()).toBe(element);
    await expect.element(input).toHaveAccessibleDescription('For the invoice.');
    act(() => root.unmount());
  });

  it.each<[string, string, ReactNode]>([
    [
      'an Input with an id of its own',
      'textbox',
      <Field key="f">
        <FieldLabel>Email</FieldLabel>
        <Input id="own" />
      </Field>,
    ],
    [
      'an InputNumber with an id of its own',
      'spinbutton',
      <Field key="f">
        <FieldLabel>Email</FieldLabel>
        <InputNumber id="own" />
      </Field>,
    ],
    [
      'a Checkbox with an id of its own',
      'checkbox',
      <Field key="f">
        <FieldLabel>Email</FieldLabel>
        <Checkbox id="own" />
      </Field>,
    ],
    [
      'a RadioGroup linked by hand to a label with an id of its own',
      'radiogroup',
      <Field key="f">
        <FieldLabel id="label">Email</FieldLabel>
        <RadioGroup aria-labelledby="label" id="own" />
      </Field>,
    ],
  ])('names on the server, and after hydration, %s', async (_, role, app) => {
    const container = document.createElement('div');
    document.body.append(container);
    onTestFinished(() => container.remove());
    container.innerHTML = renderToString(app);
    const element = container.querySelector('#own');
    const named = page.getByRole(role, { name: 'Email', exact: true });

    expect(named.element()).toBe(element);
    // A mismatch is a console error, which fails the test.
    const root = await act(async () => hydrateRoot(container, app));

    expect(named.element()).toBe(element);
    act(() => root.unmount());
  });

  // The server points them to a label that is not there. Browsers go on to the `<label>`, but not the names that
  // Vitest computes: a Chromium, a Firefox and a WebKit gave the right one.
  it.each<[string, ReactNode]>([
    [
      'a Checkbox with a text of its own and no FieldLabel',
      <Field key="f">
        <Checkbox id="own">Email</Checkbox>
      </Field>,
    ],
    [
      'a label with an id of its own and htmlFor',
      <Field key="f">
        <FieldLabel htmlFor="own" id="label">
          Email
        </FieldLabel>
        <Input id="own" />
      </Field>,
    ],
  ])('leaves the name to the <label> on the server with %s', async (_, app) => {
    const container = document.createElement('div');
    document.body.append(container);
    onTestFinished(() => container.remove());
    container.innerHTML = renderToString(app);
    const control = container.querySelector('#own') as HTMLInputElement;

    expect([...(control.labels ?? [])].map((label) => label.textContent)).toEqual(['Email']);
    expect(document.getElementById(control.getAttribute('aria-labelledby') ?? '')).toBeNull();

    const root = await act(async () => hydrateRoot(container, app));

    expect(control).toHaveAccessibleName('Email');
    act(() => root.unmount());
  });

  it('describes once a control that points to a part with an id of its own', async () => {
    const container = document.createElement('div');
    document.body.append(container);
    onTestFinished(() => container.remove());
    const app = (
      <Field>
        <FieldLabel>Email</FieldLabel>
        <Input aria-describedby="help" />
        <FieldDescription id="help">For the invoice.</FieldDescription>
        <FieldError>Not valid.</FieldError>
      </Field>
    );
    container.innerHTML = renderToString(app);
    const input = container.querySelector('input') as HTMLInputElement;

    expect(input).toHaveAccessibleDescription('For the invoice. Not valid.');
    const root = await act(async () => hydrateRoot(container, app));
    expect(input.getAttribute('aria-describedby')?.split(' ')).toEqual([
      'help',
      container.querySelector('.jarl-field-error')?.id,
    ]);
    act(() => root.unmount());
  });

  it.each([undefined, 'city'])(
    'hydrates a control that arrives later, with the id %s',
    async (id) => {
      const container = document.createElement('div');
      document.body.append(container);
      onTestFinished(() => container.remove());

      let finish = () => {};
      const loading = new Promise<void>((resolve) => {
        finish = resolve;
      });
      const app = (wait: boolean) => (
        <Field>
          <FieldLabel>City</FieldLabel>
          <Suspense>
            <LateInput id={id} until={wait ? loading : undefined} />
          </Suspense>
          <FieldDescription>Where you live.</FieldDescription>
        </Field>
      );
      container.innerHTML = renderToString(app(false));
      // A mismatch is a console error, which fails the test.
      const root = await act(async () => hydrateRoot(container, app(true)));
      await act(async () => finish());

      const input = page.getByRole('textbox', { name: 'City', exact: true });
      await expect.element(input).toHaveAccessibleDescription('Where you live.');
      expect(input.element().getAttribute('aria-describedby')?.split(' ')).toHaveLength(1);
      act(() => root.unmount());
    },
  );

  it('leaves the control as wide as the Field, and the label as its text', () => {
    render(
      <Themed>
        <div style={{ width: 300 }}>
          <Email />
          <Field>
            <Checkbox>I accept</Checkbox>
          </Field>
        </div>
      </Themed>,
    );

    expect(page.getByRole('textbox').element().getBoundingClientRect().width).toBe(300);
    expect(labelOf('Email').getBoundingClientRect().width).toBeLessThan(100);
    expect(
      page.getByRole('checkbox').element().closest('label')?.getBoundingClientRect().width,
    ).toBeLessThan(150);
  });

  it('describes a group on the server too, and shows that it is disabled', async () => {
    const app = (disabled = false) => (
      <Themed>
        <FieldGroup disabled={disabled}>
          <FieldLegend>Topics</FieldLegend>
          <Checkbox>Events</Checkbox>
          <Field>
            <FieldLabel>Other</FieldLabel>
            <Input />
          </Field>
          <FieldDescription>One or more.</FieldDescription>
          <FieldError>Choose a topic.</FieldError>
        </FieldGroup>
      </Themed>
    );
    const container = document.createElement('div');
    document.body.append(container);
    onTestFinished(() => container.remove());
    container.innerHTML = renderToString(app());

    const group = page.getByRole('group', { name: 'Topics' });
    const described = 'One or more. Choose a topic.';
    await expect.element(group).toHaveAccessibleDescription(described);

    // A mismatch is a console error, which fails the test.
    const root = await act(async () => hydrateRoot(container, app()));
    await expect.element(group).toHaveAccessibleDescription(described);
    expect(['Topics', 'Other'].map(looksDisabled)).toEqual([false, false]);

    await act(async () => root.render(app(true)));
    expect(['Topics', 'Other'].map(looksDisabled)).toEqual([true, true]);
    act(() => root.unmount());
  });

  it('does not gray out a control in the legend of a disabled group, which still works', () => {
    render(
      <Themed>
        <FieldGroup disabled>
          <FieldLegend>
            <Checkbox>Send me news</Checkbox>
          </FieldLegend>
          <Checkbox>Events</Checkbox>
        </FieldGroup>
      </Themed>,
    );
    const isDisabled = (name: string) =>
      page.getByRole('checkbox', { name }).element().matches(':disabled');

    expect(['Send me news', 'Events'].map(isDisabled)).toEqual([false, true]);
    expect(['Send me news', 'Events'].map(looksDisabled)).toEqual([false, true]);
  });

  it('takes no room for an error that is empty', () => {
    const { rerender } = render(
      <Themed>
        <Email />
      </Themed>,
    );
    const bottom = (element: Element) => element.getBoundingClientRect().bottom;

    expect(bottom(page.getByTestId('field').element())).toBe(bottom(labelOf('For the invoice.')));

    rerender(
      <Themed>
        <Email error="Not valid." />
      </Themed>,
    );
    expect(bottom(page.getByTestId('field').element())).toBe(bottom(labelOf('Not valid.')));
  });

  it('keeps its icon beside the first line, whatever the error holds, and on paper', () => {
    render(
      <Themed>
        <Field>
          <Input aria-label="Name" />
          <FieldError data-testid="error">
            <ul>
              <li>Too short.</li>
            </ul>
          </FieldError>
        </Field>
      </Themed>,
    );
    const error = page.getByTestId('error').element();

    expect(page.getByText('Too short.').element().getBoundingClientRect().top).toBe(
      error.getBoundingClientRect().top,
    );
    // Each engine has the property with the prefix, without it or with both.
    const style = getComputedStyle(error, '::before');
    expect(
      ['print-color-adjust', '-webkit-print-color-adjust'].map((name) =>
        style.getPropertyValue(name),
      ),
    ).toContain('exact');
  });

  it('shows in the label the state of its own control', () => {
    const inner = (
      <>
        <Field>
          <FieldLabel>Street</FieldLabel>
          <Input required />
        </Field>
        <Field>
          <FieldLabel>City</FieldLabel>
          <Input disabled />
        </Field>
      </>
    );
    render(
      <Themed>
        <Field>
          <FieldLabel>Address</FieldLabel>
          <Input />
          <Dialog modal={false} open>
            <DialogContent aria-label="Address">{inner}</DialogContent>
          </Dialog>
        </Field>
        <Field>
          <FieldLabel>Seats</FieldLabel>
          <InputGroup>
            <InputNumber defaultValue={1} max={1} />
            <InputGroupAddon>
              <InputNumberIncrement />
              <Checkbox aria-label="Fixed" required />
            </InputGroupAddon>
          </InputGroup>
        </Field>
        <Field>
          <FieldLabel>Plan</FieldLabel>
          <Input disabled focusable />
        </Field>
        <Field>
          <div>
            <FieldLabel>Tax number</FieldLabel>
            <button type="button">Help</button>
          </div>
          <Input required />
        </Field>
        <Field>
          <FieldLabel>Volume</FieldLabel>
          <Slider aria-disabled aria-required />
        </Field>
        <Field>
          <InputGroup>
            <InputGroupAddon>
              <FieldLabel>Weight</FieldLabel>
            </InputGroupAddon>
            <Input disabled required />
          </InputGroup>
        </Field>
      </Themed>,
    );
    const labels = ['Address', 'Street', 'City', 'Seats', 'Plan', 'Tax number', 'Volume', 'Weight'];

    expect(labels.filter(hasMark)).toEqual(['Street', 'Tax number', 'Volume', 'Weight']);
    expect(labels.filter(looksDisabled)).toEqual(['City', 'Plan', 'Volume', 'Weight']);
  });

  describe('with fields inside fields', () => {
    // Each thing that holds more fields: in the page, they are inside the Field around it.
    const around = {
      'a dialog': (field: ReactNode, own: AriaAttributes) => (
        <>
          <Slider {...own} />
          <Dialog modal={false} open>
            <DialogContent aria-label="Dialog">{field}</DialogContent>
          </Dialog>
        </>
      ),
      'an option': (field: ReactNode, own: AriaAttributes) => (
        <RadioGroup {...own}>{field}</RadioGroup>
      ),
    };
    type Around = keyof typeof around;

    const own = (hasState: boolean): AriaAttributes =>
      hasState ? { 'aria-disabled': true, 'aria-required': true } : {};

    /** A Field in each of `path`, from the outside in. Only the ones in `states` are required and disabled. */
    const nest = (path: Around[], states: number[], level = 0): ReactNode => {
      const [first, ...rest] = path;
      const state = own(states.includes(level));

      return (
        <Field>
          <FieldLabel>{`Level ${level}`}</FieldLabel>
          {first ? around[first](nest(rest, states, level + 1), state) : <Slider {...state} />}
        </Field>
      );
    };

    const Levels = [0, 1, 2];
    const States = [[0], [1], [2], [0, 2], [1, 2]];
    const shown = (look: (text: string) => boolean) =>
      Levels.filter((level) => look(`Level ${level}`));

    it.each<[Around, Around]>([
      ['a dialog', 'a dialog'],
      ['a dialog', 'an option'],
      ['an option', 'a dialog'],
      ['an option', 'an option'],
    ])('shows in each label the state of its own control, in %s with %s', (first, second) => {
      for (const states of States) {
        const { unmount } = render(<Themed>{nest([first, second], states)}</Themed>);

        expect(shown(hasMark)).toEqual(states);
        expect(shown(looksDisabled)).toEqual(states);
        unmount();
      }
    });

    it('does it too when they are all in a dialog', () => {
      for (const states of States) {
        const { unmount } = render(
          <Themed>
            <Dialog modal={false} open>
              <DialogContent aria-label="Order">
                {nest(['a dialog', 'an option'], states)}
              </DialogContent>
            </Dialog>
          </Themed>,
        );

        expect(shown(hasMark)).toEqual(states);
        expect(shown(looksDisabled)).toEqual(states);
        unmount();
      }
    });
  });
});

describe('The asterisk of a control with a text of its own', () => {
  // The width, and not the content of the asterisk: WebKit reports it also where it shows none.
  const grows = (example: (required: boolean) => ReactNode, selector: string) => {
    const { container, rerender } = render(<Themed>{example(false)}</Themed>);
    const width = () =>
      (container.querySelector(selector) as Element).getBoundingClientRect().width;
    const before = width();

    rerender(<Themed>{example(true)}</Themed>);

    return width() > before;
  };

  it.each<[string, (required: boolean) => ReactNode]>([
    ['a Checkbox', (required) => <Checkbox required={required}>Accept</Checkbox>],
    ['a Switch', (required) => <Switch required={required}>Accept</Switch>],
    [
      'a Checkbox in a Field with no FieldLabel',
      (required) => (
        <Field>
          <Checkbox required={required}>Accept</Checkbox>
        </Field>
      ),
    ],
    [
      'a custom checkbox',
      (required) => (
        <div className="jarl-checkbox-label">
          <OwnCheckbox aria-required={required} />
          <span>Accept</span>
        </div>
      ),
    ],
    [
      'a row',
      (required) => (
        <label className="jarl-switch-row">
          <span>Accept</span>
          <Switch required={required} />
        </label>
      ),
    ],
    [
      'a row with the switch first',
      (required) => (
        <label className="jarl-switch-row">
          <SwitchControl>
            <Switch required={required} />
            <SwitchThumb />
          </SwitchControl>
          <span>Accept</span>
        </label>
      ),
    ],
    [
      'a row with a box around the switch',
      (required) => (
        <label className="jarl-switch-row">
          <span>Accept</span>
          <span className="end">
            <Switch required={required} />
          </span>
        </label>
      ),
    ],
    ['a custom row', (required) => <OwnRow aria-required={required} />],
  ])('is after the text of %s', (_, example) => {
    expect(grows(example, 'span:not([class], [aria-hidden])')).toBe(true);
  });

  it.each<[string, (required: boolean) => ReactNode, string]>([
    [
      'the text of a Checkbox whose FieldLabel has it',
      (required) => (
        <Field>
          <FieldLabel>Terms</FieldLabel>
          <Checkbox required={required}>Accept</Checkbox>
        </Field>
      ),
      '.jarl-checkbox-label > span',
    ],
    [
      'the text of a row whose FieldLabel has it',
      (required) => (
        <Field>
          <FieldLabel>Terms</FieldLabel>
          <label className="jarl-switch-row" style={{ inlineSize: 200 }}>
            <span>Accept</span>
            <Switch required={required} />
          </label>
        </Field>
      ),
      '.jarl-switch-row > span',
    ],
    [
      'the box around the switch of a row',
      (required) => (
        <label className="jarl-switch-row">
          Accept
          <span className="end">
            <Switch required={required} />
          </span>
        </label>
      ),
      '.end',
    ],
    [
      'the icon of a row with its text loose',
      (required) => (
        <label className="jarl-switch-row">
          <span aria-hidden="true" className="icon">
            i
          </span>
          Accept
          <Switch required={required} />
        </label>
      ),
      '.icon',
    ],
  ])('is not on %s', (_, example, selector) => {
    expect(grows(example, selector)).toBe(false);
  });

  it('leaves the click target of a custom checkbox with its text loose', () => {
    const { container } = render(
      <Themed>
        <div className="jarl-checkbox-label">
          Accept <OwnCheckbox aria-required />
        </div>
      </Themed>,
    );
    const target = getComputedStyle(
      container.querySelector('.jarl-checkbox') as Element,
      '::after',
    );

    expect(target.content).toBe('""');
    expect(target.marginInlineStart).toBe('0px');
  });
});
