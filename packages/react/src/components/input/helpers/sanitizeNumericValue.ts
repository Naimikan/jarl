import { isNumericChar } from './isNumericChar';

export const sanitizeInputValue = (value: string): string =>
  value.split('').filter(isNumericChar).join('');
