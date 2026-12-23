/** The characters a locale writes numbers with. */
export interface NumberSymbols {
  decimal: string;
  /** The ten digits, `0` to `9`: other than ASCII in some locales (`ar-EG`). */
  digits: string[];
  /** Empty when the locale does not group digits. */
  group: string;
  minus: string;
}

export const getNumberSymbols = (locale?: Intl.LocalesArgument): NumberSymbols => {
  const parts = new Intl.NumberFormat(locale).formatToParts(-1234567.8);
  const find = (type: Intl.NumberFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? '';
  const plain = new Intl.NumberFormat(locale, { useGrouping: false });

  return {
    decimal: find('decimal') || '.',
    digits: Array.from({ length: 10 }, (_, digit) => plain.format(digit)),
    group: find('group'),
    minus: find('minusSign') || '-',
  };
};
