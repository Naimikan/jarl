import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { NO_INDEX } from '@/lib/metadata';

// No guides written yet: out of search results until there are.
export const metadata: Metadata = { title: 'Guides', ...NO_INDEX };

export default function GuidesLayout({ children }: { children: ReactNode }) {
  return <main className="page-main">{children}</main>;
}
