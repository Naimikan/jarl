import { Positions } from '../../constants';
import type { AnchoredElementPosition } from '../../types/AnchoredElement.types';

type PositionWithoutAuto = Omit<AnchoredElementPosition, 'auto'>;

interface GetArrowHeightParams {
  arrowElement: HTMLDivElement | null;
  position: PositionWithoutAuto;
}

export const getArrowHeight = ({ arrowElement, position }: GetArrowHeightParams): number => {
  if (arrowElement) {
    const arrowStyles = window.getComputedStyle(arrowElement);

    const parsedArrowHeight = parseInt(arrowStyles.height, 10);
    let parsedArrowBorder = 0;

    const leftPositions: Partial<PositionWithoutAuto>[] = [
      Positions.topLeft,
      Positions.top,
      Positions.topRight,
    ];

    if (leftPositions.includes(position)) {
      parsedArrowBorder = parseInt(arrowStyles.borderBottom, 10);
    } else {
      parsedArrowBorder = parseInt(arrowStyles.borderTop, 10);
    }

    return parsedArrowHeight + parsedArrowBorder;
  }

  return 0;
};
