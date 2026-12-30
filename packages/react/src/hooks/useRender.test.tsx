import { act, fireEvent, render, screen } from '@testing-library/react';
import {
  createRef,
  lazy,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  Suspense,
} from 'react';
import { describe, expect, it, vi } from 'vitest';

import type { RenderProp } from '@/utils/types/types';

import { useRender } from './useRender';

type PartProps = {
  'aria-describedby'?: string;
  children?: ReactNode;
  className?: string;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  ref?: Ref<HTMLButtonElement>;
  style?: { color?: string; display?: string };
  title?: string;
};

const Part = ({
  defaults,
  render: renderProp,
  onClick,
  ...props
}: PartProps & { defaults?: Partial<PartProps>; render?: RenderProp<PartProps> }) =>
  useRender(
    renderProp,
    {
      ...props,
      className: props.className ? `jarl-part ${props.className}` : 'jarl-part',
      'data-part': '',
      onClick: (event: MouseEvent<HTMLElement>) => {
        onClick?.(event);
        event.currentTarget.setAttribute('data-clicked', '');
      },
    } as PartProps,
    (fallbackProps) => <button type="button" {...fallbackProps} />,
    defaults,
  );

describe('useRender', () => {
  it('renders the fallback without render', () => {
    render(<Part>Open</Part>);

    const button = screen.getByRole('button', { name: 'Open' });

    expect(button.className).toBe('jarl-part');
    expect(button.hasAttribute('data-part')).toBe(true);
  });

  it('renders the given element with the part props merged in', () => {
    render(
      <Part className="extra" render={<a className="link" href="/docs" />}>
        Docs
      </Part>,
    );

    const link = screen.getByRole('link', { name: 'Docs' });

    expect(link.getAttribute('href')).toBe('/docs');
    expect(link.hasAttribute('data-part')).toBe(true);
    expect(link.className).toBe('jarl-part extra link');
  });

  it('keeps the element children when the part has none', () => {
    render(<Part render={<a href="/docs">Docs</a>} />);

    expect(screen.getByRole('link', { name: 'Docs' }).className).toBe('jarl-part');
  });

  it('uses the part children over the element children', () => {
    render(<Part render={<a href="/docs">Element</a>}>Part</Part>);

    expect(screen.getByRole('link').textContent).toBe('Part');
  });

  it('gives the part value over the element value for other props', () => {
    render(<Part render={<a data-part="element" href="/docs" />}>Docs</Part>);

    expect(screen.getByRole('link').getAttribute('data-part')).toBe('');
  });

  it('runs the element handler first and lets it cancel the part handler', () => {
    const order: string[] = [];

    render(
      <Part
        render={
          <button
            onClick={(event) => {
              order.push('element');
              event.preventDefault();
            }}
            type="button"
          />
        }
      >
        Open
      </Part>,
    );

    const element = screen.getByText('Open');

    fireEvent.click(element);

    expect(order).toEqual(['element']);
    expect(element.hasAttribute('data-clicked')).toBe(false);
  });

  it('runs the part handler after the element handler', () => {
    const onElementClick = vi.fn();

    render(<Part render={<button onClick={onElementClick} type="button" />}>Open</Part>);

    const element = screen.getByText('Open');

    fireEvent.click(element);

    expect(onElementClick).toHaveBeenCalledOnce();
    expect(element.hasAttribute('data-clicked')).toBe(true);
  });

  it('merges the styles, with the part winning', () => {
    render(
      <Part render={<span style={{ color: 'red', display: 'block' }} />} style={{ color: 'blue' }}>
        Open
      </Part>,
    );

    const element = screen.getByText('Open');

    expect(element.style.color).toBe('blue');
    expect(element.style.display).toBe('block');
  });

  it('sets both the part ref and the element ref, and clears them on unmount', () => {
    const partRef = createRef<HTMLButtonElement>();
    const elementRef = createRef<HTMLAnchorElement>();

    const { unmount } = render(
      <Part ref={partRef} render={<a href="/docs" ref={elementRef} />}>
        Docs
      </Part>,
    );

    const link = screen.getByRole('link', { name: 'Docs' });

    expect(partRef.current).toBe(link);
    expect(elementRef.current).toBe(link);

    unmount();

    expect(partRef.current).toBeNull();
    expect(elementRef.current).toBeNull();
  });

  it('does not attach the refs again on a render with the same refs', () => {
    const partRef = vi.fn();
    const elementRef = createRef<HTMLAnchorElement>();
    const element = (
      <a href="/docs" ref={elementRef}>
        Docs
      </a>
    );

    const { rerender } = render(
      <Part ref={partRef} render={element}>
        Docs
      </Part>,
    );
    const calls = partRef.mock.calls.length;

    rerender(
      <Part ref={partRef} render={element}>
        Docs
      </Part>,
    );

    expect(partRef.mock.calls.length).toBe(calls);
  });

  it('keeps a prop of the element that the part leaves undefined', () => {
    render(
      <Part render={<a href="/docs" style={{ color: 'red' }} title="Docs" />} style={undefined}>
        Docs
      </Part>,
    );

    expect(screen.getByText('Docs').style.color).toBe('red');
  });

  it('passes the part props, ref included, to a render function', () => {
    const ref = createRef<HTMLButtonElement>();

    render(
      <Part
        ref={ref}
        render={({ ref: partRef, ...props }) => (
          <div ref={partRef as Ref<HTMLDivElement>} {...props} />
        )}
      >
        Docs
      </Part>,
    );

    const element = screen.getByText('Docs');

    expect(element.tagName).toBe('DIV');
    expect(element.className).toBe('jarl-part');
    expect(ref.current).toBe(element);
  });

  it('keeps the description of the element next to the one of the part', () => {
    render(
      <Part aria-describedby="part" render={<button aria-describedby="own" type="button" />}>
        Open
      </Part>,
    );

    expect(screen.getByRole('button').getAttribute('aria-describedby')).toBe('own part');
  });

  it('uses a default only when neither the part nor the element sets the prop', () => {
    const defaults = { children: 'Default', title: 'Default' };

    render(
      <>
        <Part defaults={defaults} />
        <Part defaults={defaults} render={<a href="/a" />} />
        <Part
          defaults={defaults}
          render={
            <a href="/b" title="Element">
              Element
            </a>
          }
        />
        <Part
          defaults={defaults}
          render={
            <a href="/c" title="Element">
              Element
            </a>
          }
          title="Part"
        >
          Part
        </Part>
        <Part defaults={defaults} render={(props) => <em {...(props as object)} />} />
      </>,
    );

    for (const [text, count] of [
      ['Default', 3],
      ['Element', 1],
      ['Part', 1],
    ] as const) {
      const elements = screen.getAllByText(text);

      expect(elements).toHaveLength(count);
      expect(elements.map((element) => element.title)).toEqual(Array(count).fill(text));
    }
  });

  // How an element gets here from a Server Component that is async, or from a long page.
  it('waits for an element that React resolves later', async () => {
    let resolve = (_module: { default: ReactElement }) => {};
    const promise = new Promise((done) => {
      resolve = done;
    });
    const later = lazy(() => promise as never) as unknown as ReactElement;

    render(
      <Suspense fallback="Loading">
        <Part render={later} />
      </Suspense>,
    );

    expect(document.body.textContent).toBe('Loading');

    await act(async () => resolve({ default: <a href="/docs">Docs</a> }));

    expect(screen.getByRole('link', { name: 'Docs' }).className).toBe('jarl-part');
  });

  it.each([undefined, 'a:1'])(
    'keeps the element when it stops being deferred, key %s',
    async (key) => {
      const element = (
        <a href="/docs" key={key}>
          Docs
        </a>
      );
      const later = lazy(async () => ({ default: element }) as never) as unknown as ReactElement;
      const { rerender } = await act(async () => render(<Part render={later} />));
      const link = screen.getByRole('link');

      rerender(<Part render={element} />);

      expect(screen.getByRole('link')).toBe(link);
    },
  );

  it('mounts a deferred element again when its key changes', async () => {
    const getLater = (key: string) =>
      lazy(async () => ({ default: <b key={key}>Docs</b> }) as never) as unknown as ReactElement;
    const { rerender } = await act(async () => render(<Part render={getLater('a')} />));
    const element = screen.getByText('Docs');

    await act(async () => rerender(<Part render={getLater('b')} />));

    expect(screen.getByText('Docs')).not.toBe(element);
  });
});
