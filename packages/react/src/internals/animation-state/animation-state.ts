export const AnimationStates = {
  closed: 'closed',
  closing: 'closing',
  opening: 'opening',
  opened: 'opened',
} as const;

export type AnimationState = (typeof AnimationStates)[keyof typeof AnimationStates];
