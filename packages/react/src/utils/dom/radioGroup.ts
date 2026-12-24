const isRadio = (element: Element | null): element is HTMLInputElement =>
  (element as HTMLInputElement | null)?.type === 'radio' &&
  (element as HTMLInputElement).name !== '';

// Each shadow root has its own groups.
export const isSameGroup = (radio: Element | null, other: Element | null): boolean =>
  isRadio(radio) &&
  isRadio(other) &&
  radio.name === other.name &&
  radio.form === other.form &&
  radio.getRootNode() === other.getRootNode();

/** Where Tab stops in the radio group of an element: the checked radio, or the first when none is. */
export const getGroupStop = (element: HTMLElement, controls: HTMLElement[]): HTMLElement => {
  const group = controls.filter((each) => isSameGroup(each, element)) as HTMLInputElement[];

  return group.find((radio) => radio.checked) ?? group[0] ?? element;
};
