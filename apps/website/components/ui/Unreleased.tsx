import type { ReactNode } from 'react';

import { getUnreleasedEntry, isUnreleased, UNRELEASED_LABEL } from '@/lib/unreleased';

import { Callout } from './Callout';

const UnreleasedCallout = ({ children }: { children: ReactNode }) => (
  <Callout className="callout" data-kind="warning" role="note">
    <p>
      <strong>{UNRELEASED_LABEL}</strong> {children}
    </p>
  </Callout>
);

export interface UnreleasedProps {
  /** The last version without it. The notice goes away with the next one. */
  after: string;
  /** What is not released: a prop, an attribute, a look. */
  children: ReactNode;
}

/** A notice for a part of a page. A page of an entry point that is not released has its own. */
export const Unreleased = ({ after, children }: UnreleasedProps) =>
  isUnreleased(after) ? <UnreleasedCallout>{children}</UnreleasedCallout> : null;

/** The notice of a page about an entry point that is not released. */
export const UnreleasedPage = ({ href }: { href: string }) => {
  const entry = getUnreleasedEntry(href);

  return entry ? (
    <UnreleasedCallout>
      <code>{entry}</code>.
    </UnreleasedCallout>
  ) : null;
};
