import { act, fireEvent, render, screen } from '@testing-library/react';
import { type ComponentPropsWithRef, createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Button } from '@/components/button/components/Button';
import { useButton } from '@/components/button/hooks/useButton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/tooltip';
import { finishClosing, stubPopoverApi } from '@/utilities/floating/hooks/popover.test-utils';

import { Dialog } from './Dialog';
import { DialogClose } from './DialogClose';
import { DialogContent } from './DialogContent';
import { DialogDescription } from './DialogDescription';
import { DialogTitle } from './DialogTitle';
import { DialogTrigger } from './DialogTrigger';

stubPopoverApi();

const Example = ({ defaultOpen = false }: { defaultOpen?: boolean }) => (
  <Dialog defaultOpen={defaultOpen}>
    <DialogTrigger>Delete</DialogTrigger>
    <DialogContent className="custom" data-testid="content">
      <DialogTitle>Delete the file?</DialogTitle>
      <DialogDescription>It cannot be undone.</DialogDescription>
      <DialogClose>Cancel</DialogClose>
    </DialogContent>
  </Dialog>
);

const OnlyWhileOpen = ({ onClosed }: { onClosed: () => void }) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Dialog onClosed={onClosed} onOpenChange={setOpen} open={open}>
        <DialogTrigger>Delete</DialogTrigger>
        {open ? (
          <DialogContent aria-label="Delete" data-testid="content">
            <DialogClose>Cancel</DialogClose>
          </DialogContent>
        ) : null}
      </Dialog>
      <p>The page</p>
    </>
  );
};

// The button that opens the inner dialog goes away with it, and that dialog has no trigger.
const OpenerGoesAway = () => {
  const [open, setOpen] = useState(false);

  return (
    <Dialog>
      <DialogTrigger>Settings</DialogTrigger>
      <DialogContent aria-label="Settings" data-testid="content">
        {open ? null : (
          <button onClick={() => setOpen(true)} type="button">
            Reset
          </button>
        )}
        <Dialog onOpenChange={setOpen} open={open}>
          {open ? (
            <DialogContent aria-label="Reset">
              <DialogClose>Cancel</DialogClose>
            </DialogContent>
          ) : null}
        </Dialog>
      </DialogContent>
    </Dialog>
  );
};

const content = () => screen.getByTestId('content');

const Card = (props: ComponentPropsWithRef<'div'>) => (
  <div {...useButton({ nativeButton: false, ...props })} />
);

// Spread, because the linter takes a literal `role={undefined}` for a mistake.
const undefinedRole = { role: undefined };

describe('Dialog', () => {
  it('renders each part with its element and class', () => {
    render(<Example />);

    expect(screen.getByText('Delete').tagName).toBe('BUTTON');
    expect(screen.getByText('Delete').getAttribute('type')).toBe('button');
    expect(content().tagName).toBe('DIV');
    expect(content().className).toBe('jarl-dialog custom');
    expect(screen.getByText('Delete the file?').tagName).toBe('H2');
    expect(screen.getByText('Delete the file?').className).toBe('jarl-dialog-title');
    expect(screen.getByText('It cannot be undone.').tagName).toBe('P');
    expect(screen.getByText('It cannot be undone.').className).toBe('jarl-dialog-description');
    expect(screen.getByText('Cancel').className).toBe('jarl-dialog-close');
  });

  it('opens from the trigger and closes from DialogClose', async () => {
    render(<Example />);

    fireEvent.click(screen.getByText('Delete'));
    expect(content().dataset.state).toBe('open');
    expect(screen.getByText('Delete').getAttribute('aria-expanded')).toBe('true');

    fireEvent.click(screen.getByText('Cancel'));
    expect(content().dataset.state).toBe('closed');

    await finishClosing();
  });

  it('gives the page and the focus back when the content is only rendered while it is open', async () => {
    const onClosed = vi.fn();

    render(<OnlyWhileOpen onClosed={onClosed} />);

    const trigger = screen.getByText('Delete');

    act(() => trigger.focus());
    await act(async () => fireEvent.click(trigger));

    expect(screen.getByText('The page').inert).toBe(true);

    await act(async () => fireEvent.click(screen.getByText('Cancel')));

    expect(screen.queryByTestId('content')).toBeNull();
    expect(screen.getByText('The page').inert).toBe(false);
    expect(document.activeElement).toBe(trigger);
    expect(onClosed).toHaveBeenCalledTimes(1);
  });

  it('gives the focus to the dialog around it when what opened it is gone', async () => {
    render(<OpenerGoesAway />);

    await act(async () => fireEvent.click(screen.getByText('Settings')));

    const reset = screen.getByText('Reset');

    act(() => reset.focus());
    await act(async () => fireEvent.click(reset));

    expect(document.activeElement).toBe(screen.getByText('Cancel'));

    await act(async () => fireEvent.click(screen.getByText('Cancel')));

    expect(document.activeElement).toBe(content());
  });

  it('keeps the tap that closes it from the page when it is only rendered while it is open', async () => {
    const onPageClick = vi.fn();

    render(
      <>
        <button onClick={onPageClick} type="button">
          Page
        </button>
        <OnlyWhileOpen onClosed={() => {}} />
      </>,
    );

    const page = screen.getByText('Page');

    await act(async () => fireEvent.click(screen.getByText('Delete')));
    // On touch, `click` comes after `pointerup`, once the page is no longer inert.
    fireEvent.pointerDown(page, { pointerType: 'touch' });
    fireEvent.pointerUp(page, { pointerType: 'touch' });
    fireEvent.click(page, { detail: 1 });

    expect(screen.queryByTestId('content')).toBeNull();
    expect(onPageClick).not.toHaveBeenCalled();
  });

  it('names and describes the dialog with its title and description', () => {
    render(<Example defaultOpen />);

    const title = screen.getByText('Delete the file?');
    const description = screen.getByText('It cannot be undone.');

    expect(content().getAttribute('role')).toBe('dialog');
    expect(content().getAttribute('aria-modal')).toBe('true');
    expect(content().getAttribute('aria-labelledby')).toBe(title.id);
    expect(content().getAttribute('aria-describedby')).toBe(description.id);
  });

  it('forwards refs to the elements', () => {
    const triggerRef = createRef<HTMLButtonElement>();
    const contentRef = createRef<HTMLDivElement>();
    const titleRef = createRef<HTMLHeadingElement>();
    const closeRef = createRef<HTMLButtonElement>();

    render(
      <Dialog>
        <DialogTrigger ref={triggerRef}>Open</DialogTrigger>
        <DialogContent ref={contentRef}>
          <DialogTitle ref={titleRef}>Title</DialogTitle>
          <DialogClose ref={closeRef}>Close</DialogClose>
        </DialogContent>
      </Dialog>,
    );

    expect(triggerRef.current).toBe(screen.getByText('Open'));
    expect(contentRef.current?.getAttribute('role')).toBe('dialog');
    expect(titleRef.current).toBe(screen.getByText('Title'));
    expect(closeRef.current).toBe(screen.getByText('Close'));
  });

  it('renders the trigger and the close button with a Button through render', async () => {
    render(
      <Dialog>
        <DialogTrigger render={<Button data-color="blue" />}>Open</DialogTrigger>
        <DialogContent data-testid="content">
          <DialogTitle>Title</DialogTitle>
          <DialogClose render={<Button className="extra" />}>Close</DialogClose>
        </DialogContent>
      </Dialog>,
    );

    const trigger = screen.getByText('Open');

    expect(trigger.className).toBe('jarl-button');
    expect(trigger.dataset.color).toBe('blue');
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(screen.getByText('Close').className).toBe('jarl-button jarl-dialog-close extra');

    fireEvent.click(trigger);
    expect(content().dataset.state).toBe('open');

    fireEvent.click(screen.getByText('Close'));
    expect(content().dataset.state).toBe('closed');

    await finishClosing();
  });

  it('renders another heading level through render', () => {
    const ref = createRef<HTMLHeadingElement>();

    render(
      <Dialog defaultOpen>
        <DialogContent data-testid="content">
          {/* biome-ignore lint/a11y/useHeadingContent: DialogTitle gives the heading its children. */}
          <DialogTitle ref={ref} render={<h3 />}>
            Address
          </DialogTitle>
        </DialogContent>
      </Dialog>,
    );

    const title = screen.getByText('Address');

    expect(title.tagName).toBe('H3');
    expect(ref.current).toBe(title);
    expect(content().getAttribute('aria-labelledby')).toBe(title.id);
  });

  it('moves focus to the title instead of a text field when initialFocus points at it', () => {
    const title = createRef<HTMLHeadingElement>();

    render(
      <Dialog initialFocus={title}>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent data-testid="content">
          <DialogTitle ref={title} tabIndex={-1}>
            Rename
          </DialogTitle>
          <input aria-label="Name" />
        </DialogContent>
      </Dialog>,
    );
    fireEvent.click(screen.getByText('Open'));

    expect(document.activeElement).toBe(screen.getByText('Rename'));
  });

  it('passes the props to a render function, ref included', () => {
    const ref = createRef<HTMLSpanElement>();

    render(
      <Dialog>
        <DialogTrigger nativeButton={false} ref={ref} render={(props) => <span {...props} />}>
          Open
        </DialogTrigger>
        <DialogContent data-testid="content">
          <DialogTitle>Title</DialogTitle>
        </DialogContent>
      </Dialog>,
    );

    const trigger = screen.getByText('Open');

    expect(trigger.tagName).toBe('SPAN');
    expect(trigger.getAttribute('role')).toBe('button');
    expect(trigger.tabIndex).toBe(0);
    expect(ref.current).toBe(trigger);

    fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(content().dataset.state).toBe('open');
  });

  it('gives the button role to a non-native trigger with role={undefined}', () => {
    render(
      <Dialog>
        <DialogTrigger {...undefinedRole} nativeButton={false} render={<div />}>
          Open
        </DialogTrigger>
      </Dialog>,
    );

    expect(screen.getByText('Open').getAttribute('role')).toBe('button');
  });

  it('runs the consumer handler first, and does not open when it prevents the default', () => {
    const onClick = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());

    render(
      <Dialog>
        <DialogTrigger onClick={onClick}>Open</DialogTrigger>
        <DialogContent data-testid="content">
          <DialogTitle>Title</DialogTitle>
        </DialogContent>
      </Dialog>,
    );

    fireEvent.click(screen.getByText('Open'));

    expect(onClick).toHaveBeenCalledOnce();
    expect(content().dataset.state).toBe('closed');
  });

  it.each([true, undefined])(
    'does not activate the element in render while disabled, but keeps its hover, focus and end of a press (focusable: %s)',
    (focusable) => {
      const activation = vi.fn();
      const onFocus = vi.fn();
      const onPointerEnter = vi.fn();
      const onPointerUp = vi.fn();
      const onBlur = vi.fn();
      const button = (
        <Button
          onBlur={onBlur}
          onClick={activation}
          onDoubleClick={activation}
          onFocus={onFocus}
          onKeyDown={activation}
          onKeyUp={activation}
          onMouseDown={activation}
          onPointerDown={activation}
          onPointerEnter={onPointerEnter}
          onPointerUp={onPointerUp}
          onTouchStart={activation}
        />
      );
      render(
        <Dialog defaultOpen>
          <DialogTrigger disabled focusable={focusable} render={button}>
            Open
          </DialogTrigger>
          <DialogContent aria-label="Settings">
            <DialogClose disabled focusable={focusable} render={button}>
              Close
            </DialogClose>
          </DialogContent>
        </Dialog>,
      );

      for (const text of ['Open', 'Close']) {
        const element = screen.getByText(text);

        fireEvent.pointerEnter(element);
        fireEvent.pointerDown(element);
        fireEvent.pointerUp(element);
        fireEvent.mouseDown(element);
        fireEvent.touchStart(element);
        fireEvent.click(element);
        fireEvent.doubleClick(element);
        fireEvent.keyDown(element, { key: 'Enter' });
        fireEvent.keyUp(element, { key: 'Enter' });
        fireEvent.focus(element);
        fireEvent.blur(element);
      }

      expect(activation).not.toHaveBeenCalled();
      expect(onFocus).toHaveBeenCalledTimes(2);
      expect(onPointerEnter).toHaveBeenCalledTimes(2);
      expect(onPointerUp).toHaveBeenCalledTimes(2);
      expect(onBlur).toHaveBeenCalledTimes(2);
    },
  );

  it.each([
    ['an element', <Card key="card" />],
    ['a function', (props: object) => <Card {...props} />],
  ])('keeps a non-native disabled button out of the tab order: %s', (_name, card) => {
    const example = (focusable?: boolean) => (
      <Dialog>
        <DialogTrigger disabled focusable={focusable} nativeButton={false} render={card}>
          Open
        </DialogTrigger>
      </Dialog>
    );
    const { rerender } = render(example());

    expect(screen.getByText('Open').hasAttribute('tabindex')).toBe(false);

    rerender(example(true));
    expect(screen.getByText('Open').getAttribute('tabindex')).toBe('0');
  });

  it('does not activate a non-native element in render while disabled', () => {
    const onClick = vi.fn();
    render(
      <Dialog>
        <DialogTrigger disabled focusable nativeButton={false} render={<Card onClick={onClick} />}>
          Open
        </DialogTrigger>
      </Dialog>,
    );

    fireEvent.click(screen.getByText('Open'));
    fireEvent.keyDown(screen.getByText('Open'), { key: 'Enter' });
    expect(onClick).not.toHaveBeenCalled();
  });

  it('keeps the type of the element in render', () => {
    render(
      <Dialog defaultOpen>
        <DialogTrigger render={<Button type="submit">Open</Button>} />
        <DialogContent aria-label="Settings">
          <DialogClose render={<Button type="submit">Save</Button>} />
          <DialogClose render={<Button>Cancel</Button>} />
          <DialogClose render={<Button type="submit">Part</Button>} type="reset" />
          <Tooltip>
            <DialogClose
              render={<TooltipTrigger render={<Button type="submit">Nested</Button>} />}
            />
            <TooltipContent>Saves the changes</TooltipContent>
          </Tooltip>
        </DialogContent>
      </Dialog>,
    );

    const getType = (text: string) => (screen.getByText(text) as HTMLButtonElement).type;

    expect(getType('Open')).toBe('submit');
    expect(getType('Save')).toBe('submit');
    expect(getType('Cancel')).toBe('button');
    expect(getType('Part')).toBe('reset');
    expect(getType('Nested')).toBe('submit');
  });

  it('keeps the role and the tab stop of a non-native element in render', () => {
    const item = (
      <div role="menuitem" tabIndex={-1}>
        Rename
      </div>
    );
    const { rerender } = render(
      <Dialog>
        <DialogTrigger nativeButton={false} render={item} />
      </Dialog>,
    );

    expect(screen.getByRole('menuitem').tabIndex).toBe(-1);

    rerender(
      <Dialog>
        <DialogTrigger nativeButton={false} render={<div>Rename</div>} />
      </Dialog>,
    );

    expect(screen.getByRole('button', { name: 'Rename' }).tabIndex).toBe(0);
  });

  it('takes a non-native element in render out of the tab order with focusable={false}', () => {
    render(
      <Dialog>
        <DialogTrigger
          focusable={false}
          nativeButton={false}
          render={
            <div role="menuitem" tabIndex={0}>
              Rename
            </div>
          }
        />
      </Dialog>,
    );

    expect(screen.getByRole('menuitem').tabIndex).toBe(-1);
  });

  it('does not activate the element in render of a tooltip in between while disabled', () => {
    const onClick = vi.fn();
    render(
      <Dialog>
        <Tooltip>
          <DialogTrigger
            disabled
            focusable
            render={<TooltipTrigger render={<Button onClick={onClick} />} />}
          >
            Open
          </DialogTrigger>
          <TooltipContent>Not now</TooltipContent>
        </Tooltip>
      </Dialog>,
    );

    fireEvent.click(screen.getByText('Open'));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('is announced as disabled with a focusable Button in a render function', () => {
    render(
      <Dialog>
        <DialogTrigger disabled render={(props) => <Button {...props} focusable />}>
          Open
        </DialogTrigger>
      </Dialog>,
    );
    const trigger = screen.getByText('Open') as HTMLButtonElement;

    expect(trigger.disabled).toBe(false);
    expect(trigger.getAttribute('aria-disabled')).toBe('true');
    expect(trigger.getAttribute('data-disabled')).toBe('true');
  });

  it('looks disabled with disabled, focusable and a Button in render', () => {
    render(
      <Dialog defaultOpen>
        <DialogTrigger disabled focusable render={<Button />}>
          Open
        </DialogTrigger>
        <DialogContent aria-label="Settings">
          <DialogClose disabled focusable render={<Button />}>
            Close
          </DialogClose>
        </DialogContent>
      </Dialog>,
    );

    for (const text of ['Open', 'Close']) {
      expect(screen.getByText(text).getAttribute('aria-disabled')).toBe('true');
      expect(screen.getByText(text).getAttribute('data-disabled')).toBe('true');
    }
  });

  it('does not open from a trigger whose rendered element is disabled', () => {
    render(
      <Dialog>
        <DialogTrigger render={<Button disabled />}>Open</DialogTrigger>
        <DialogContent aria-label="Settings" data-testid="content" />
      </Dialog>,
    );

    const trigger = screen.getByText('Open') as HTMLButtonElement;

    expect(trigger.disabled).toBe(true);

    fireEvent.click(trigger);

    expect(content().dataset.state).toBe('closed');
  });

  it('does not close from a DialogClose whose rendered element is disabled', () => {
    render(
      <Dialog defaultOpen>
        <DialogContent aria-label="Settings" data-testid="content">
          <DialogClose render={<Button disabled />}>Close</DialogClose>
        </DialogContent>
      </Dialog>,
    );

    const close = screen.getByText('Close') as HTMLButtonElement;

    expect(close.disabled).toBe(true);

    fireEvent.click(close);

    expect(content().dataset.state).toBe('open');
  });

  it('does not open from a disabled trigger', () => {
    render(
      <Dialog>
        <DialogTrigger disabled focusable>
          Open
        </DialogTrigger>
        <DialogContent data-testid="content">
          <DialogTitle>Title</DialogTitle>
        </DialogContent>
      </Dialog>,
    );

    fireEvent.click(screen.getByText('Open'));

    expect(content().dataset.state).toBe('closed');
  });

  it('throws a clear error for a part outside a Dialog', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() => render(<DialogClose>Close</DialogClose>)).toThrow(
      'Jarl: DialogClose must be used inside a Dialog.',
    );
  });

  describe('headless contract', () => {
    it('forwards className and the rest of the props (aria, data, id) to each part', () => {
      render(
        <Dialog defaultOpen>
          <DialogTrigger aria-describedby="hint" className="t" data-part="trigger" id="trigger">
            Open
          </DialogTrigger>
          <DialogContent className="c" data-part="content" data-testid="content">
            <DialogTitle className="ti" data-part="title" lang="en">
              Title
            </DialogTitle>
            <DialogDescription className="d" data-part="description" lang="en">
              Description
            </DialogDescription>
            <DialogClose aria-describedby="hint" className="cl" data-part="close" id="close">
              Close
            </DialogClose>
          </DialogContent>
        </Dialog>,
      );
      const parts = {
        close: screen.getByText('Close'),
        content: content(),
        description: screen.getByText('Description'),
        title: screen.getByText('Title'),
        trigger: screen.getByText('Open'),
      };

      for (const [name, element] of Object.entries(parts)) {
        expect(element.dataset.part).toBe(name);
      }

      expect(parts.trigger.className).toBe('t');
      expect(parts.trigger.id).toBe('trigger');
      expect(parts.trigger.getAttribute('aria-describedby')).toBe('hint');
      expect(parts.content.className).toBe('jarl-dialog c');
      expect(parts.title.className).toBe('jarl-dialog-title ti');
      expect(parts.title.lang).toBe('en');
      expect(parts.description.className).toBe('jarl-dialog-description d');
      expect(parts.close.className).toBe('jarl-dialog-close cl');
      expect(parts.close.id).toBe('close');
      expect(parts.close.getAttribute('aria-describedby')).toBe('hint');
    });

    it('does not inject any inline style', () => {
      render(<Example defaultOpen />);

      for (const element of [
        screen.getByText('Delete'),
        content(),
        screen.getByText('Delete the file?'),
        screen.getByText('It cannot be undone.'),
        screen.getByText('Cancel'),
      ]) {
        expect(element.hasAttribute('style')).toBe(false);
      }
    });
  });
});
