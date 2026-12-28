import { act, fireEvent, render, screen } from '@testing-library/react';
import { cloneElement, type ReactElement, type ReactNode, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { finishClosing, stubPopoverApi } from '@/utilities/floating/hooks/popover.test-utils';

import { useTooltip } from './useTooltip';
import type { UseTooltipProps } from '../types/Tooltip.types';

stubPopoverApi();

interface ExampleProps extends UseTooltipProps {
  describedBy?: string;
  label?: string;
  message?: ReactNode;
  onClick?: () => void;
  text?: ReactNode;
}

const Example = ({
  describedBy,
  label,
  message = 'For 30 days',
  onClick,
  text = 'Archive',
  ...options
}: ExampleProps) => {
  const { getTooltipProps, getTriggerProps } = useTooltip({ id: 'tip', ...options });

  return (
    <>
      <button
        type="button"
        {...getTriggerProps({ 'aria-describedby': describedBy, 'aria-label': label, onClick })}
      >
        {text}
      </button>
      <span {...getTooltipProps()}>{message}</span>
    </>
  );
};

const Message = () => {
  const [text, setText] = useState('Save');

  return <i onPointerMove={() => setText('Saves a copy')}>{text}</i>;
};

const Field = ({ element }: { element: ReactElement }) => {
  const { getTooltipProps, getTriggerProps } = useTooltip({ defaultOpen: true });

  return (
    <>
      {cloneElement(element, getTriggerProps())}
      <span {...getTooltipProps()}>Search</span>
    </>
  );
};

const trigger = () => screen.getByRole('button');
const isOpen = () =>
  screen.getByRole('tooltip', { hidden: true }).getAttribute('data-state') === 'open';
const wait = (milliseconds: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(milliseconds);
  });
const enter = () => fireEvent.pointerEnter(trigger(), { pointerType: 'mouse' });
const leave = () => fireEvent.pointerLeave(trigger(), { pointerType: 'mouse' });

describe('useTooltip', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(async () => {
    await finishClosing();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('delay', () => {
    it.each([
      ['400 ms by default', undefined, 400, 100],
      ['a number for both', 200, 200, 200],
      ['one for each', { close: 300, open: 50 }, 50, 300],
      ['only the closing one', { close: 300 }, 400, 300],
    ])('waits %s', async (_name, delay, toOpen, toClose) => {
      render(<Example {...(delay === undefined ? {} : { delay })} />);

      enter();
      await wait(toOpen - 1);
      expect(isOpen()).toBe(false);
      await wait(1);
      expect(isOpen()).toBe(true);

      leave();
      await wait(toClose - 1);
      expect(isOpen()).toBe(true);
      await wait(1);
      expect(isOpen()).toBe(false);
    });

    it('still waits when the focus leaves with the pointer on the trigger', async () => {
      const onOpenChange = vi.fn();

      render(<Example onOpenChange={onOpenChange} />);
      enter();
      await wait(200);
      fireEvent.blur(trigger());
      expect(isOpen()).toBe(false);
      await wait(199);
      expect(isOpen()).toBe(false);
      await wait(1);
      expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(
        true,
        expect.objectContaining({ reason: 'hover' }),
      );
    });
  });

  describe('a press on the trigger', () => {
    it('closes it until the pointer comes back, and tells why', async () => {
      const onOpenChange = vi.fn();
      const onClick = vi.fn();

      render(<Example onClick={onClick} onOpenChange={onOpenChange} />);
      enter();
      await wait(400);
      onOpenChange.mockClear();

      fireEvent.click(trigger());
      expect(isOpen()).toBe(false);
      expect(onClick).toHaveBeenCalledOnce();
      expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false, {
        event: expect.any(Event),
        reason: 'trigger-press',
      });

      await wait(1000);
      expect(isOpen()).toBe(false);

      leave();
      enter();
      await wait(400);
      expect(isOpen()).toBe(true);
    });

    it('cancels a tooltip that was about to open, with no call', async () => {
      const onOpenChange = vi.fn();

      render(<Example onOpenChange={onOpenChange} />);
      enter();
      await wait(200);
      fireEvent.click(trigger());
      await wait(1000);

      expect(isOpen()).toBe(false);
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it('stays closed when the focus leaves after a press made before it opened', async () => {
      render(<Example />);
      act(() => trigger().focus());
      act(() => trigger().blur());
      enter();
      await wait(200);
      fireEvent.click(trigger());
      fireEvent.blur(trigger());
      await wait(1000);

      expect(isOpen()).toBe(false);
    });

    it('leaves a controlled one open while its owner says so', async () => {
      render(<Example open />);

      fireEvent.click(trigger());
      await wait(0);

      expect(isOpen()).toBe(true);
    });
  });

  describe('description', () => {
    const describedBy = () => trigger().getAttribute('aria-describedby');

    it.each([
      ['another text', { label: 'Archive', message: 'For 30 days' }, 'tip'],
      ['the aria-label', { label: 'Archive', message: 'Archive', text: null }, null],
      ['the text of the trigger', { message: ' Archive ' }, null],
      ['the name in another case', { label: 'Archive', message: 'archive' }, null],
      [
        'the text next to a hidden icon',
        {
          message: 'Favorite',
          text: [
            <i aria-hidden="true" key="i">
              ★
            </i>,
            ' Favorite',
          ],
        },
        null,
      ],
      [
        'the alt of an image',
        { text: <img alt="Archive" src="data:," />, message: 'Archive' },
        null,
      ],
      [
        'the label of an icon',
        { text: <svg aria-label="Archive" role="img" />, message: 'Archive' },
        null,
      ],
      [
        'the name and an image that adds to it',
        { message: ['Archive ', <img alt="for good" key="i" src="data:," />] },
        'tip',
      ],
      [
        'the text of a hidden icon',
        { label: 'Archive', message: 'box', text: <i aria-hidden="true">box</i> },
        'tip',
      ],
      [
        'the name, with a description of yours',
        { describedBy: 'note', message: 'Archive' },
        'note',
      ],
      ['another text, with a description of yours', { describedBy: 'note' }, 'note tip'],
    ] as [string, ExampleProps, string | null][])(
      'is right when the message is %s',
      (_name, props, expected) => {
        render(<Example {...props} />);

        expect(describedBy()).toBe(expected);
      },
    );

    it('follows a message that changes', async () => {
      const { rerender } = render(<Example label="Mute" message="Mute" />);

      expect(describedBy()).toBeNull();
      rerender(<Example label="Mute" message="Mute for everyone" />);
      await wait(0);
      expect(describedBy()).toBe('tip');
    });
  });

  it('turns off with disabled, description included', async () => {
    const { rerender } = render(<Example />);

    enter();
    await wait(400);
    expect(isOpen()).toBe(true);

    rerender(<Example disabled />);
    await wait(0);
    expect(isOpen()).toBe(false);
    expect(trigger().hasAttribute('aria-describedby')).toBe(false);

    leave();
    enter();
    await wait(1000);
    expect(isOpen()).toBe(false);
  });

  it.each([
    ['defaultOpen', { defaultOpen: true }],
    ['open', { open: true }],
  ] as [string, UseTooltipProps][])('stays closed with disabled and %s', (_name, props) => {
    render(<Example disabled {...props} />);

    expect(isOpen()).toBe(false);
  });

  it('asks to close when disabled turns on with open, and only then', async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<Example disabled onOpenChange={onOpenChange} open />);

    rerender(<Example onOpenChange={onOpenChange} open />);
    expect(onOpenChange).not.toHaveBeenCalled();

    rerender(<Example disabled onOpenChange={onOpenChange} open />);
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false, { reason: 'programmatic' });

    rerender(<Example disabled={false} onOpenChange={onOpenChange} open={false} />);
    rerender(<Example disabled onOpenChange={onOpenChange} open={false} />);
    await finishClosing();
    expect(onOpenChange).toHaveBeenCalledTimes(1);
  });

  it('keeps the delay to open when it is given as undefined', async () => {
    render(<Example delay={{ open: undefined }} />);

    enter();
    await wait(399);
    expect(isOpen()).toBe(false);
  });

  it('describes the trigger again when a child changes the message on its own', async () => {
    render(<Example message={<Message />} text="Save" />);
    expect(trigger().hasAttribute('aria-describedby')).toBe(false);

    fireEvent.pointerMove(screen.getByText('Save', { selector: 'i' }));
    await wait(0);
    expect(trigger().getAttribute('aria-describedby')).toBe('tip');
  });

  describe('warnings', () => {
    it.each([
      ['a trigger with no name', { text: <svg aria-hidden="true" /> }, 'accessible name'],
      ['a name only in a hidden icon', { text: <i aria-hidden="true">box</i> }, 'accessible name'],
      ['a control inside', { message: <a href="/help">Help</a> }, 'cannot hold links'],
    ] as [string, ExampleProps, string][])('warns about %s', (_name, props, message) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      render(<Example defaultOpen {...props} />);

      expect(warn).toHaveBeenCalledWith(expect.stringContaining(message));
    });

    it.each([
      ['its text', {}],
      ['aria-label', { label: 'Archive', text: null }],
      ['the alt of an image', { text: <img alt="Archive" src="data:," /> }],
    ] as [string, ExampleProps][])('accepts a name from %s', (_name, props) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      render(<Example defaultOpen {...props} />);

      expect(warn).not.toHaveBeenCalled();
    });

    it.each([
      ['a placeholder', <input key="i" placeholder="Search" />],
      ['the value of a submit button', <input key="i" type="submit" value="Save" />],
      ['the default of a submit button', <input key="i" type="submit" />],
      ['another element', <input aria-labelledby="name" key="i" />],
    ])('accepts a name from %s', (_name, element) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      render(
        <>
          <span id="name">Name</span>
          <Field element={element} />
        </>,
      );

      expect(warn).not.toHaveBeenCalled();
    });

    it.each([
      ['a trigger that takes no focus', <b key="b">Beta</b>, 'cannot take the focus'],
      [
        'a tooltip inside a label',
        <input aria-label="Name" key="i" />,
        'inside a <label>',
        'label' as const,
      ],
    ])('warns about %s', (_name, element, message, wrapper: 'label' | 'div' = 'div') => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const Wrapper = wrapper;

      render(
        <Wrapper>
          <Field element={element} />
        </Wrapper>,
      );

      expect(warn).toHaveBeenCalledWith(expect.stringContaining(message));
    });

    it('knows the name a label or another element gives, to not repeat it', () => {
      render(
        <>
          <label htmlFor="field">Search</label>
          <Field element={<input id="field" />} />
        </>,
      );

      expect(screen.getByRole('textbox').hasAttribute('aria-describedby')).toBe(false);
    });
  });
});
