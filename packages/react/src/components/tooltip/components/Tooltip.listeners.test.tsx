import { act, fireEvent, render, screen } from '@testing-library/react';
import { Activity, type ReactElement, Suspense, use } from 'react';
import { createPortal } from 'react-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useAnchored } from '@/utilities/floating';
import { stubPopoverApi } from '@/utilities/floating/hooks/popover.test-utils';

import { Tooltip } from './Tooltip';
import { TooltipContent } from './TooltipContent';
import { TooltipTrigger } from './TooltipTrigger';

stubPopoverApi();

/** The listeners that are on the document and the window now, by type. */
const spyOnListeners = () => {
  const types: string[] = [];

  for (const target of [document, window]) {
    const { addEventListener, removeEventListener } = target;

    vi.spyOn(target, 'addEventListener').mockImplementation((...args: unknown[]) => {
      types.push(args[0] as string);
      addEventListener.apply(target, args as Parameters<typeof addEventListener>);
    });
    vi.spyOn(target, 'removeEventListener').mockImplementation((...args: unknown[]) => {
      const index = types.indexOf(args[0] as string);

      if (index >= 0) {
        types.splice(index, 1);
      }

      removeEventListener.apply(target, args as Parameters<typeof removeEventListener>);
    });
  }

  return types;
};

const Named = ({ name }: { name: string }) => (
  <Tooltip>
    <TooltipTrigger render={<input aria-label={name} />} />
    <TooltipContent>{`About ${name}`}</TooltipContent>
  </Tooltip>
);

const Menu = () => {
  const { getFloatingProps, getTriggerProps } = useAnchored({ openOn: 'click' });

  return (
    <>
      <button type="button" {...getTriggerProps()}>
        Menu
      </button>
      <div {...getFloatingProps()}>Items</div>
    </>
  );
};

const Wait = ({ promise }: { promise: Promise<void> | undefined }) => {
  if (promise) {
    use(promise);
  }

  return null;
};

const press = () => {
  fireEvent.pointerDown(document.body);
  fireEvent.pointerUp(document.body);
};

const field = (name: string) => screen.getByRole('textbox', { name });
const isOpen = (name: string) =>
  screen.getByText(`About ${name}`).getAttribute('data-state') === 'open';

describe('The listeners of Tooltip', () => {
  afterEach(() => vi.restoreAllMocks());

  it('are the same for one tooltip as for many, and go with the last one', () => {
    const container = document.createElement('div');

    document.body.append(container);
    // React adds its own the first time it renders in a container.
    const { rerender, unmount } = render(<p />, { container });
    const listeners = spyOnListeners();

    rerender(<Named name="a" />);
    const one = [...listeners].sort();

    expect(one).toContain('pointerdown');

    rerender(
      <>
        {Array.from({ length: 50 }, (_, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the list does not change.
          <Named key={index} name={`n${index}`} />
        ))}
      </>,
    );
    expect([...listeners].sort()).toEqual(one);

    unmount();
    expect(listeners).toEqual([]);
    container.remove();
  });

  it('stay while there is a tooltip left', () => {
    const { rerender } = render(
      <>
        <Named key="a" name="a" />
        <Named key="b" name="b" />
      </>,
    );

    rerender(<Named key="b" name="b" />);

    fireEvent.pointerDown(document.body);
    act(() => field('b').focus());
    expect(isOpen('b')).toBe(false);

    act(() => field('b').blur());
    fireEvent.keyDown(document.body, { key: 'Tab' });
    act(() => field('b').focus());
    expect(isOpen('b')).toBe(true);
  });

  it('remember the press when the only tooltip there is changes its trigger', () => {
    const swap = (trigger: ReactElement) => (
      <Tooltip>
        <TooltipTrigger render={trigger} />
        <TooltipContent>About b</TooltipContent>
      </Tooltip>
    );
    const { rerender } = render(swap(<input aria-label="a" />));

    fireEvent.pointerDown(document.body);
    rerender(swap(<textarea aria-label="b" />));
    act(() => field('b').focus());

    expect(isOpen('b')).toBe(false);
  });

  it('tell a tooltip nothing of what came before it', () => {
    const { rerender } = render(<Named key="a" name="a" />);

    fireEvent.pointerDown(document.body);
    fireEvent.pointerUp(document.body);
    rerender(
      <>
        <Named key="a" name="a" />
        <Named key="b" name="b" />
      </>,
    );
    act(() => field('b').focus());

    expect(isOpen('b')).toBe(true);
  });

  it('do not make a trigger that only opens on click ignore it while an arrow key is down', () => {
    render(
      <>
        <Named name="a" />
        <Menu />
      </>,
    );

    fireEvent.keyDown(document.body, { key: 'ArrowDown' });
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));

    expect(screen.getByText('Items').getAttribute('data-state')).toBe('open');
  });

  it('remember the press when a Suspense hides the tooltip and shows it again', async () => {
    const suspense = (promise?: Promise<void>) => (
      <Suspense fallback="Loading">
        <Wait promise={promise} />
        <Named name="a" />
      </Suspense>
    );
    const { rerender } = render(suspense());
    let resolve = () => {};
    const promise = new Promise<void>((done) => {
      resolve = done;
    });

    press();
    await act(async () => rerender(suspense(promise)));
    expect(screen.getByText('Loading')).toBeTruthy();
    await act(async () => resolve());
    act(() => field('a').focus());

    expect(isOpen('a')).toBe(false);
  });

  it('remember the press when an Activity hides the tooltip and shows it again', () => {
    const activity = (mode: 'hidden' | 'visible') => (
      <Activity mode={mode}>
        <Named name="a" />
      </Activity>
    );
    const { rerender } = render(activity('visible'));

    press();
    rerender(activity('hidden'));
    rerender(activity('visible'));
    act(() => field('a').focus());

    expect(isOpen('a')).toBe(false);
  });

  it('remember a press on the page for a trigger that it renders in an iframe', () => {
    const iframe = document.createElement('iframe');

    document.body.append(iframe);

    const { body } = iframe.contentDocument as Document;
    const framed = (shown: boolean) => (
      <Tooltip>
        {shown && createPortal(<TooltipTrigger render={<input aria-label="b" />} />, body)}
        <TooltipContent>About b</TooltipContent>
      </Tooltip>
    );
    const { rerender, unmount } = render(framed(false));

    press();
    rerender(framed(true));
    act(() => body.querySelector('input')?.focus());

    expect(isOpen('b')).toBe(false);
    unmount();
    iframe.remove();
  });

  it('do not tell a tooltip of an arrow key that went down before it was there', async () => {
    const two = (second: boolean) => (
      <>
        <Named key="a" name="a" />
        {second && (
          <Tooltip defaultOpen key="b">
            <TooltipTrigger render={<input aria-label="b" />} />
            <TooltipContent>About b</TooltipContent>
          </Tooltip>
        )}
      </>
    );
    const { rerender } = render(two(false));

    fireEvent.keyDown(document.body, { key: 'ArrowDown' });
    rerender(two(true));
    expect(isOpen('b')).toBe(true);
    // It closes in a microtask.
    await act(async () => field('b').click());

    expect(isOpen('b')).toBe(false);
  });
});
