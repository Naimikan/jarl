import type { ReactNode } from 'react';

import { BOOST_WEIGHT } from '@/lib/search';

/**
 * The name of something the docs have no page for. It counts more in the search than the same words in other pages,
 * and a search with only its words starts with its section. Only for a few: they move the rest down.
 */
export const SearchBoost = ({ children }: { children: ReactNode }) => (
  <span data-pagefind-weight={BOOST_WEIGHT}>{children}</span>
);
