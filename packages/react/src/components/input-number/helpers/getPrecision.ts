/** The number of decimals of a number, also in exponential notation (`1e-7` has 7). */
export const getPrecision = (value: number): number => {
  if (!Number.isFinite(value)) {
    return 0;
  }

  const [mantissa = '', exponent] = value.toString().split('e');
  const decimals = mantissa.split('.')[1]?.length ?? 0;

  return Math.max(0, decimals - Number(exponent ?? 0));
};
