import { isDefinedAndNotNull } from '../../../utils/assert/isDefinedAndNotNull';

interface GetValidatedValueParams {
  max: number;
  min: number;
  value?: number;
}

export const getValidatedValue = ({
  value,
  min,
  max,
}: GetValidatedValueParams): number | undefined => {
  if (isDefinedAndNotNull(value)) {
    return Math.max(min, Math.min(max, value));
  }

  return value;
};
