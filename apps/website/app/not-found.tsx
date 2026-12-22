import Link from 'next/link';
import type { Metadata } from 'next';

import { DOCS_HOME_HREF } from '@/constants';

import './not-found.css';

// Next adds `noindex` to this page on its own.
export const metadata: Metadata = { title: 'Page not found' };

const NotFound = () => (
  <main className="not-found" id="content">
    <p className="not-found__code">404</p>
    <h1>Page not found</h1>
    <p className="not-found__text">This page does not exist, or it has moved.</p>
    <div className="not-found__actions">
      <Link className="jarl-button" data-color="blue" href={DOCS_HOME_HREF}>
        Go to the docs
      </Link>
      <Link className="jarl-button" data-variant="ghost" href="/">
        Home
      </Link>
    </div>
  </main>
);

export default NotFound;
