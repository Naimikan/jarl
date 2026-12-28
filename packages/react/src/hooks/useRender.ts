import {
  type CSSProperties,
  cloneElement,
  isValidElement,
  type ReactElement,
  type Ref,
  useMemo,
} from 'react';

import { composeRefs } from '@/utils/react/composeRefs';
import { mergeProps } from '@/utils/react/mergeProps';
import type { RenderProp } from '@/utils/types/types';

type RenderedProps = {
  'aria-describedby'?: string | undefined;
  children?: unknown;
  className?: string | undefined;
  style?: CSSProperties | undefined;
};

type ElementProps = RenderedProps & { ref?: Ref<unknown> };

const joinTokens = (own: string | undefined, other: string | undefined) =>
  own && other ? `${own} ${other}` : (own ?? other);

/** What `useButton` does not run while disabled. Hover, focus and the end of a press stay. */
const NO_ACTIVATION = {
  onClick: undefined,
  onDoubleClick: undefined,
  onKeyDown: undefined,
  onKeyUp: undefined,
  onMouseDown: undefined,
  onPointerDown: undefined,
  onTouchStart: undefined,
};

/**
 * A prop of the element in `render`. When that element is a part with its own `render`, such as a
 * `TooltipTrigger`, the element at the end counts too.
 */
export const getRenderedProp = (render: unknown, key: string): unknown => {
  let element = render;

  while (isValidElement<Record<string, unknown>>(element)) {
    const value = element.props[key];

    if (value !== undefined) {
      return value;
    }

    element = element.props.render;
  }

  return undefined;
};

/**
 * Renders a part with the element the consumer passed in `render`, or with `fallback`.
 *
 * - An element (`render={<a href="/" />}`) is cloned with the part's props merged into its own: its
 *   handlers run first and can stop the part's with `event.preventDefault()`, the class names,
 *   `aria-describedby` and `anchor-name` are joined, the refs composed, and for anything else the part's
 *   value wins, unless it is undefined. The part's `children` replace the element's, unless the part has
 *   none.
 *   While the part has `data-disabled`, the element's handlers that activate it do not run.
 * - A function (`render={(props) => <a {...props} />}`) gets the part's props, `ref` included.
 *
 * `defaults` are the values of the part that nobody asked for, such as `type="button"`: each one applies
 * only when neither the part nor the element sets that prop.
 */
export const useRender = <P extends RenderedProps>(
  render: RenderProp<P> | undefined,
  partProps: P,
  fallback: (props: P) => ReactElement,
  defaults: Partial<P> = {},
): ReactElement => {
  const props = { ...partProps };

  for (const key of Object.keys(defaults) as Extract<keyof P, string>[]) {
    if (props[key] === undefined && getRenderedProp(render, key) === undefined) {
      props[key] = defaults[key] as P[typeof key];
    }
  }

  const element = isValidElement<ElementProps>(render) ? render : undefined;
  const elementRef = element?.props.ref;
  const ownRef = (props as ElementProps).ref;

  // Always a callback, so a render function can put it on any element.
  const ref = useMemo(() => composeRefs(ownRef, elementRef), [ownRef, elementRef]);

  if (typeof render === 'function') {
    return render({ ...props, ref });
  }

  if (!element) {
    return fallback({ ...props, ref });
  }

  const { ref: _ref, ...rest } = props as ElementProps;
  // What the part leaves undefined is the element's to say, such as `disabled`.
  const own = Object.fromEntries(Object.entries(rest).filter(([, value]) => value !== undefined));
  const merged = mergeProps(
    own['data-disabled'] ? { ...element.props, ...NO_ACTIVATION } : element.props,
    own,
  );
  const anchorName = element.props.style?.anchorName;
  const partAnchorName = props.style?.anchorName;

  return cloneElement(element, {
    ...merged,
    children: props.children === undefined ? element.props.children : props.children,
    className: joinTokens(props.className, element.props.className),
    'aria-describedby': joinTokens(element.props['aria-describedby'], props['aria-describedby']),
    // Each floating element on the same trigger looks for its own name.
    ...(anchorName && partAnchorName
      ? {
          style: {
            ...element.props.style,
            ...props.style,
            anchorName: `${anchorName}, ${partAnchorName}`,
          },
        }
      : {}),
    ref,
  } as Partial<ElementProps>);
};
