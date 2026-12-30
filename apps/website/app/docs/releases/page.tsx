import type { Metadata } from 'next';

import { PageActions } from '@/components/layout/PageActions';
import { PageNavigation } from '@/components/layout/PageNavigation';
import { PageSource } from '@/components/layout/PageSource';
import { EarlierReleases } from '@/components/releases/EarlierReleases';
import { LatestRelease } from '@/components/releases/LatestRelease';
import { Prose } from '@/components/ui/Prose';
import { toMarkdownPath } from '@/lib/markdown';
import { pageMetadata } from '@/lib/metadata';
import { getReleases } from '@/lib/releases';

export const metadata: Metadata = pageMetadata({
  title: 'Releases',
  description:
    'What the latest version of @jarl-ui/react and @jarl-ui/theme changes, by component, and every earlier version.',
  markdown: toMarkdownPath('/docs/releases'),
  path: '/docs/releases/',
});

export default function ReleasesPage() {
  const [latest, ...earlier] = getReleases();

  return (
    <main className="docs-main" data-pagefind-body id="content">
      <Prose>
        <h1>Releases</h1>
        <p>
          What changed in <code>@jarl-ui/react</code> and <code>@jarl-ui/theme</code>, which share a
          version number.
        </p>
        <PageActions markdown={toMarkdownPath('/docs/releases')} />
        {latest && <LatestRelease release={latest} />}
        <EarlierReleases releases={earlier} />
      </Prose>
      <PageSource markdown={toMarkdownPath('/docs/releases')} />
      <PageNavigation href="/docs/releases" />
    </main>
  );
}
