import type { Metadata, Viewport } from 'next';

import { palette } from '@jarl-ui/theme';

import { BASE_PATH, isProduction, SITE_URL } from '@/constants';

const SITE_NAME = 'Jarl';
const DEFAULT_TITLE = 'Jarl: headless React components';
export const DEFAULT_DESCRIPTION =
  'Headless React components that take care of behavior, keyboard support and ARIA, with an optional theme.';

// Resolved against `metadataBase`, which already carries the base path.
const IMAGE = {
  url: '/social-card.png',
  width: 1200,
  height: 627,
  alt: 'Jarl: accessible React components, any CSS. The same form with no CSS, with the Jarl theme and with your CSS.',
};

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
      // For browsers without SVG icons. With no `sizes`, Chrome takes it over the SVG.
      { url: `${BASE_PATH}/favicon.ico`, sizes: '32x32' },
      // It follows the light or dark mode of the browser.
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
    { media: '(prefers-color-scheme: light)', color: palette.white },
    { media: '(prefers-color-scheme: dark)', color: palette.black },
  ],
};

interface PageMetadataOptions {
  description?: string;
  /** The path of the page's Markdown version, for the tools that prefer it to the HTML. */
  markdown?: string;
  /** The page's path without the base path, with a trailing slash: `/docs/components/button/`. */
  path: string;
  /** Shown before the site name (`Button | Jarl`). Leave it out on the home page. */
  title?: string;
}

/** Search engines cut a longer description. */
const MAX_DESCRIPTION = 160;

/** The sentences of a description that fit in a search result. The first one always goes in. */
const toShortDescription = (description: string) => {
  const [first = '', ...rest] = description.split(/(?<=[.!?]) /);
  let short = first;

  for (const sentence of rest) {
    if (short.length + 1 + sentence.length > MAX_DESCRIPTION) {
      break;
    }

    short += ` ${sentence}`;
  }

  // It introduced what the page shows next.
  return short.replace(/:$/, '.');
};

/** Title, description, canonical URL and social cards for a page that search engines should index. */
export const pageMetadata = ({
  title,
  description: fullDescription = DEFAULT_DESCRIPTION,
  markdown,
  path,
}: PageMetadataOptions): Metadata => {
  const description = toShortDescription(fullDescription);
  const fullTitle = title ? `${title} | ${SITE_NAME}` : DEFAULT_TITLE;

  return {
    title: title ?? { absolute: DEFAULT_TITLE },
    description,
    alternates: { canonical: path, types: markdown ? { 'text/markdown': markdown } : undefined },
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      locale: 'en_US',
      url: path,
      title: fullTitle,
      description,
      images: [IMAGE],
    },
    twitter: { card: 'summary_large_image', title: fullTitle, description, images: [IMAGE] },
  };
};
