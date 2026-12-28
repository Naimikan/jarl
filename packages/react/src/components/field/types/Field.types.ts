import type { ComponentPropsWithRef, HTMLAttributes, Ref, RefCallback } from 'react';

import type { RenderProp } from '@/utils/types/types';

/** Props of `Field`: everything a `<div>` accepts. The state of the control goes on the control. */
export type FieldProps = ComponentPropsWithRef<'div'>;

/** Props of `FieldGroup`: everything a `<fieldset>` accepts, such as `disabled`. */
export type FieldGroupProps = ComponentPropsWithRef<'fieldset'>;

/** Props of `FieldLegend`: everything a `<legend>` accepts. */
export type FieldLegendProps = ComponentPropsWithRef<'legend'>;

/** Props of `FieldLabel`: everything a `<label>` accepts. */
export type FieldLabelProps = ComponentPropsWithRef<'label'>;

/**
 * The props a part passes to the element it renders through `render`. The ref is a callback, so it
 * fits any element.
 */
export type FieldPartRenderProps = HTMLAttributes<HTMLElement> & {
  ref?: RefCallback<HTMLElement>;
};

/** Typed as any element: `render` may change the element a part renders. */
interface FieldPartRef {
  /** The element rendered: the default one, or the one in `render`. */
  ref?: Ref<HTMLElement>;
}

export interface FieldDescriptionProps
  extends Omit<ComponentPropsWithRef<'p'>, 'ref'>,
    FieldPartRef {
  /**
   * The element to render instead of the `<p>`, such as a `<div>` with a list. A function gets the
   * props of the part to spread.
   */
  render?: RenderProp<FieldPartRenderProps>;
}

export interface FieldErrorProps extends Omit<ComponentPropsWithRef<'div'>, 'ref'>, FieldPartRef {
  /**
   * The element to render instead of the `<div>`, such as your own message component. Keep it mounted
   * while there is no error. A function gets the props of the part to spread.
   */
  render?: RenderProp<FieldPartRenderProps>;
}

/** The props `useField` reads. Any other prop you pass is returned too. */
export interface UseFieldProps {
  /** Ids of other elements that describe the control. The ones of the `Field` are added after them. */
  'aria-describedby'?: string | undefined;
  /** A name of its own, instead of the text of `FieldLabel`. */
  'aria-label'?: string | undefined;
  /** The elements that name the control, instead of `FieldLabel`. */
  'aria-labelledby'?: string | undefined;
  /** The id of the control. Without it, the `Field` gives it one. */
  id?: string | undefined;
}

/**
 * What `useField` returns: the props you passed, plus the ones that connect the control. Outside a
 * `Field`, only the props you passed.
 */
export type UseFieldReturn<P> = Omit<P, keyof UseFieldProps> &
  UseFieldProps & { 'data-field-control'?: true };
