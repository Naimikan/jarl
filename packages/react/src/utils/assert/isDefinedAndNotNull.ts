import { isDefined } from './isDefined';
import { isNull } from './isNull';

export const isDefinedAndNotNull = (value?: unknown): value is NonNullable<unknown> =>
  isDefined(value) && !isNull(value);
