import type { Metadata, Viewport } from 'next';

import { colors } from '@jarl/theme';

import { BASE_PATH, isProduction, SITE_URL } from '@/constants';

const SITE_NAME = 'Jarl';
const DEFAULT_TITLE = 'Jarl: headless React components';
const DEFAULT_DESCRIPTION =
  'Headless React components that take care of behavior, keyboard support and ARIA, with an optional theme.';

// Resolved against `metadataBase`, which already carries the base path.
const IMAGE = { url: '/jarl.png', width: 630, height: 630, alt: 'Jarl logo' };

/** Defaults for every page. Pages that should be indexed add their own with `pageMetadata`. */
export const ROOT_METADATA: Metadata = {
  metadataBase: new URL(isProduction ? SITE_URL : 'http://localhost:3000'),
  applicationName: SITE_NAME,
  title: { template: `%s | ${SITE_NAME}`, default: DEFAULT_TITLE },
  description: DEFAULT_DESCRIPTION,
  authors: [{ name: 'Naimikan', url: 'https://github.com/Naimikan' }],
  creator: 'Naimikan',
  // Next does not prefix these with the base path.
  manifest: `${BASE_PATH}/site.webmanifest`,
  icons: {
    icon: [
      { url: `${BASE_PATH}/favicon.ico` },
      { url: `${BASE_PATH}/favicon-96x96.png`, type: 'image/png', sizes: '96x96' },
      { url: `${BASE_PATH}/favicon.svg`, type: 'image/svg+xml' },
    ],
    apple: [{ url: `${BASE_PATH}/apple-touch-icon.png`, sizes: '180x180' }],
  },
  // Google Search Console ownership of https://naimikan.github.io/jarl/. Keep it: removing it unverifies.
  verification: { google: 'n91cev95wu6lH4Hg_QFDFqmm9QKgxbmQgQUcZuc7cxU' },
};

export const VIEWPORT: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: colors.white },
    { media: '(prefers-color-scheme: dark)', color: colors.black },
  ],
};

interface PageMetadataOptions {
  description?: string;
  /** The page's path without the base path, with a trailing slash: `/docs/components/button/`. */
  path: string;
  /** Shown before the site name (`Button | Jarl`). Leave it out on the home page. */
  title?: string;
}

/** Title, description, canonical URL and social cards for a page that search engines should index. */
export const pageMetadata = ({
  title,
  description = DEFAULT_DESCRIPTION,
  path,
}: PageMetadataOptions): Metadata => {
  const fullTitle = title ? `${title} | ${SITE_NAME}` : DEFAULT_TITLE;

  return {
    title: title ?? { absolute: DEFAULT_TITLE },
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      locale: 'en_US',
      url: path,
      title: fullTitle,
      description,
      images: [IMAGE],
    },
    twitter: { card: 'summary', title: fullTitle, description, images: [IMAGE] },
  };
};

/** For pages with nothing to show yet: kept out of search results, links still followed. */
export const NO_INDEX: Metadata = { robots: { index: false, follow: true } };
