import type { MetadataRoute } from 'next';

import { NAVIGATION, SITE_URL } from '@/constants';
import { getReleases } from '@/lib/releases';

// Written to `out/sitemap.xml` by the static export.
export const dynamic = 'force-static';

const toUrl = (path: string) => `${SITE_URL}${path}${path.endsWith('/') ? '' : '/'}`;

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    '/',
    ...NAVIGATION.flatMap((section) => section.items.map((item) => item.href)),
    ...getReleases().map((release) => `/docs/releases/${release.slug}`),
  ];

  return paths.map((path) => ({ url: toUrl(path) }));
}
