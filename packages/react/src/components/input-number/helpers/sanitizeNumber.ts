/**
 * Keeps what a number can hold while it is typed or pasted: digits, a sign at the start, and `.` and
 * `,`, which `parseNumber` reads as decimal or thousands separators.
 */
export const sanitizeNumber = (text: string): string => {
  let result = '';

  for (const char of text) {
    if ((char >= '0' && char <= '9') || char === '.' || char === ',') {
      result += char;
    } else if ((char === '-' || char === '+') && result === '') {
      result += char;
    }
  }

  return result;
};
