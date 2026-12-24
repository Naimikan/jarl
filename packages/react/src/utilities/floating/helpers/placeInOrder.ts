import { containsComposed } from '@/utils/dom/containsComposed';

/**
 * Adds an item at the end, followed by the ones whose element is inside its own: what is inside goes on
 * top. When both open in one commit, React runs the effects of the one inside first. Returns those.
 */
export const placeInOrder = <T>(items: T[], item: T, getElement: (item: T) => Element): T[] => {
  const element = getElement(item);
  const inside = items.filter((each) => containsComposed(element, getElement(each)));
  const others = items.filter((each) => !inside.includes(each));

  items.splice(0, items.length, ...others, item, ...inside);

  return inside;
};
