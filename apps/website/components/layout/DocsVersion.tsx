'use client';

import Link from 'next/link';
import { useSelectedLayoutSegment } from 'next/navigation';

import './DocsVersion.css';

export interface DocsVersionProps {
  /** Whether the docs also describe changes that are not in `version`. */
  unreleased: boolean;
  /** The last version on npm. */
  version: string;
}

/**
 * The home and the page for an unknown path are not about a version. By the route, not the path: an unknown
 * one can start with `/docs/` too.
 */
const useIsDocs = () => useSelectedLayoutSegment() === 'docs';

const Text = ({ unreleased, version }: DocsVersionProps) => (
  <>
    <span className="visually-hidden">Docs for </span>
    {version}
    {unreleased && ' + unreleased'}
  </>
);

/** Which version the docs are for, before the links of the header. */
export const DocsVersionLink = (props: DocsVersionProps) =>
  useIsDocs() && (
    <Link className="docs-version-link" href="/docs/get-started/project-status#versions">
      <Text {...props} />
    </Link>
  );

/** The same under the name, on phones, which have no room for the links. Out of the link to the home. */
export const DocsVersion = (props: DocsVersionProps) =>
  useIsDocs() && (
    <span className="docs-version">
      <Text {...props} />
    </span>
  );
