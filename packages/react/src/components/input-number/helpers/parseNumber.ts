const NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)$/;

const count = (text: string, char: string) => text.split(char).length - 1;

/**
 * The number the user typed or pasted, or `null` for an empty field or one that is not a number yet
 * (`-`, `.`). `.` and `,` both work as the decimal separator. With both in the text, the last one is
 * the decimal separator and the other groups thousands (`1,234.5`, `1.234,5`); a separator repeated
 * on its own also groups thousands (`1,234,567`).
 */
export const parseNumber = (text: string): number | null => {
  let normalized = text.trim();
  const dots = count(normalized, '.');
  const commas = count(normalized, ',');

  if (dots && commas) {
    const decimal = normalized.lastIndexOf('.') > normalized.lastIndexOf(',') ? '.' : ',';
    const group = decimal === '.' ? ',' : '.';

    normalized = normalized.replaceAll(group, '');

    if (count(normalized, decimal) > 1) {
      return null;
    }

    normalized = normalized.replace(decimal, '.');
  } else if (dots > 1 || commas > 1) {
    normalized = normalized.replace(/[.,]/g, '');
  } else {
    normalized = normalized.replace(',', '.');
  }

  return NUMBER.test(normalized) ? Number(normalized) : null;
};
