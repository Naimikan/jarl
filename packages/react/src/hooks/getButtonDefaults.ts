import type { UseButtonProps } from '@/components/button/types/Button.types';

interface ButtonDefaults {
  role?: string | undefined;
  tabIndex?: number | undefined;
  type?: UseButtonProps['type'];
}

/**
 * Splits what `useButton` returned for a part into what its consumer asked for and what the hook added,
 * which is for the `defaults` of `useRender`: the element in `render` may have its own.
 */
export const getButtonDefaults = (
  props: UseButtonProps & { role?: string | undefined; tabIndex?: number | undefined },
  { role, tabIndex, type }: ButtonDefaults,
): { asked: ButtonDefaults; defaults: ButtonDefaults } => ({
  asked: {
    role: props.role,
    tabIndex: props.focusable === undefined ? props.tabIndex : tabIndex,
    // A non-native element has no type.
    type: type && props.type,
  },
  defaults: { role, tabIndex, type },
});
