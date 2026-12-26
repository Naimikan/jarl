import { act, render } from '@testing-library/react';
import { Activity, type ReactNode, StrictMode, Suspense, use, useRef } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest';

import { useDialog } from '@/components/dialog';
import { useTooltip } from '@/components/tooltip';

import { stubPopoverApi } from './popover.test-utils';
import { useAnchored } from './useAnchored';
import { useFloating } from './useFloating';

stubPopoverApi();

let warn: MockInstance<typeof console.warn>;

beforeEach(() => {
  vi.useFakeTimers();
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  warn.mockRestore();
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

const settle = () => act(() => vi.runAllTimersAsync());

const pending = new Promise<never>(() => {});

const Suspended = (): ReactNode => use(pending);

interface HookProps {
  useHook: typeof useAnchored | typeof useFloating;
}

const RefOutside = ({
  open,
  ready = true,
  useHook,
}: HookProps & { open: boolean; ready?: boolean }) => {
  const ref = useRef<HTMLDivElement>(null);
  const { getFloatingProps, getTriggerProps } = useHook({ open });

  // The `id` is replaced too, as it often is along with the ref.
  return (
    <>
      <button type="button" {...getTriggerProps()}>
        Open
      </button>
      {ready && <div {...getFloatingProps()} id="menu" ref={ref} />}
    </>
  );
};

const RefInside = ({ useHook }: HookProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const { getFloatingProps } = useHook({ open: true });

  return <div {...getFloatingProps({ ref })} />;
};

const NotRendered = ({ useHook }: HookProps) => {
  useHook({ open: true });

  return null;
};

const WithSuspendedContent = ({ useHook }: HookProps) => {
  const { getFloatingProps } = useHook({ open: true });

  return (
    <Suspense>
      <div {...getFloatingProps()}>
        <Suspended />
      </div>
    </Suspense>
  );
};

const InHiddenActivity = ({ useHook }: HookProps) => {
  const { getFloatingProps } = useHook({ open: true });

  return (
    <Activity mode="hidden">
      <div {...getFloatingProps()} />
    </Activity>
  );
};

const HydratedLater = ({ isServer, useHook }: HookProps & { isServer: boolean }) => {
  const { getFloatingProps } = useHook({ defaultOpen: true });

  return (
    <Suspense>
      {!isServer && <Suspended />}
      <div {...getFloatingProps()} />
    </Suspense>
  );
};

const DialogRefOutside = () => {
  const ref = useRef<HTMLDivElement>(null);
  const { getDialogProps } = useDialog({ open: true });

  return <div {...getDialogProps({ 'aria-label': 'a' })} ref={ref} />;
};

const TooltipRefOutside = () => {
  const ref = useRef<HTMLDivElement>(null);
  const { getTooltipProps, getTriggerProps } = useTooltip({ open: true });

  return (
    <>
      <button type="button" {...getTriggerProps()}>
        Save
      </button>
      <div {...getTooltipProps()} ref={ref} />
    </>
  );
};

describe.each([
  ['useFloating', useFloating],
  ['useAnchored', useAnchored],
])('%s, when the ref of the element is lost', (_, useHook) => {
  it('warns once the element should be open', async () => {
    const { rerender } = render(<RefOutside open={false} useHook={useHook} />);
    await settle();
    expect(warn).not.toHaveBeenCalled();

    rerender(<RefOutside open useHook={useHook} />);
    await settle();
    expect(warn).toHaveBeenCalledOnce();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('getFloatingProps({ ref })'));
  });

  it('does not warn when the ref goes through getFloatingProps', async () => {
    render(<RefInside useHook={useHook} />);
    await settle();
    expect(warn).not.toHaveBeenCalled();
  });

  it('does not warn while the element is not rendered, next to one that is open', async () => {
    await act(() =>
      Promise.resolve(
        render(
          <>
            <NotRendered useHook={useHook} />
            <WithSuspendedContent useHook={useHook} />
            <RefInside useHook={useHook} />
          </>,
        ),
      ),
    );
    await settle();
    expect(warn).not.toHaveBeenCalled();
  });

  it('warns when the element is rendered after it opens', async () => {
    const { rerender } = render(<RefOutside open ready={false} useHook={useHook} />);
    await settle();
    expect(warn).not.toHaveBeenCalled();

    rerender(<RefOutside open useHook={useHook} />);
    await settle();
    rerender(<RefOutside open useHook={useHook} />);
    await settle();
    expect(warn).toHaveBeenCalledOnce();
  });

  it('warns in a shadow root', async () => {
    const host = document.body.appendChild(document.createElement('div'));
    const container = host
      .attachShadow({ mode: 'open' })
      .appendChild(document.createElement('div'));
    const { unmount } = render(<RefOutside open useHook={useHook} />, { container });
    await settle();
    expect(warn).toHaveBeenCalledOnce();
    unmount();
    host.remove();
  });

  it('in StrictMode, warns once and only about the lost ref', async () => {
    render(<RefInside useHook={useHook} />, { wrapper: StrictMode });
    await settle();
    expect(warn).not.toHaveBeenCalled();

    render(<RefOutside open useHook={useHook} />, { wrapper: StrictMode });
    await settle();
    expect(warn).toHaveBeenCalledOnce();
  });

  it('does not warn about an element in a hidden Activity', async () => {
    render(<InHiddenActivity useHook={useHook} />);
    await settle();
    expect(warn).not.toHaveBeenCalled();
  });

  it('does not warn about server HTML that is not hydrated yet', async () => {
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(<HydratedLater isServer useHook={useHook} />);

    const root = await act(() =>
      Promise.resolve(hydrateRoot(container, <HydratedLater isServer={false} useHook={useHook} />)),
    );
    await settle();
    expect(container.querySelector('[data-state="open"]')).not.toBeNull();
    expect(warn).not.toHaveBeenCalled();
    act(() => root.unmount());
    container.remove();
  });

  it('does not warn in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    render(<RefOutside open useHook={useHook} />);
    await settle();
    expect(warn).not.toHaveBeenCalled();
  });
});

it.each([
  ['useDialog', DialogRefOutside, 'getDialogProps({ ref })'],
  ['useTooltip', TooltipRefOutside, 'getTooltipProps({ ref })'],
])('%s warns with the name of its function', async (_, Component, name) => {
  render(<Component />);
  await settle();
  expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining(name));
});
