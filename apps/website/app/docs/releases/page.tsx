import type { Metadata } from 'next';

import { PageNavigation } from '@/components/layout/PageNavigation';
import { ReleaseTimeline } from '@/components/releases/ReleaseTimeline';
import { Prose } from '@/components/ui/Prose';
import { pageMetadata } from '@/lib/metadata';
import { getReleases } from '@/lib/releases';

export const metadata: Metadata = pageMetadata({
  title: 'Releases',
  description: 'Changelogs for each Jarl release.',
  path: '/docs/releases/',
});

export default function ReleasesPage() {
  return (
    <main className="docs-main" data-pagefind-body id="content">
      <Prose>
        <h1>Releases</h1>
        <p>Changelogs for each Jarl release.</p>
        <ReleaseTimeline releases={getReleases()} />
      </Prose>
      <PageNavigation href="/docs/releases" />
    </main>
  );
}
