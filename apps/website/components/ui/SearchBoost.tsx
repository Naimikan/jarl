import type { ReactNode } from 'react';

/** Words that count more in the search than the same ones in other pages. Only for a few: they move the rest down. */
export const SearchBoost = ({ children }: { children: ReactNode }) => (
  <span data-pagefind-weight="10">{children}</span>
);
