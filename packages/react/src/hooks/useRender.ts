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

/**
 * Renders a part with the element the consumer passed in `render`, or with `fallback`.
 *
 * - An element (`render={<a href="/" />}`) is cloned with the part's props merged into its own: its
 *   handlers run first and can stop the part's with `event.preventDefault()`, the class names,
 *   `aria-describedby` and `anchor-name` are joined, the refs composed, and for anything else the part's
 *   value wins, unless it is undefined. The part's `children` replace the element's, unless the part has
 *   none.
 * - A function (`render={(props) => <a {...props} />}`) gets the part's props, `ref` included.
 */
export const useRender = <P extends RenderedProps>(
  render: RenderProp<P> | undefined,
  props: P,
  fallback: (props: P) => ReactElement,
): ReactElement => {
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
  const merged = mergeProps(element.props, own);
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
