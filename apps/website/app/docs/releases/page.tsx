import type { Metadata } from 'next';

import { PageNavigation } from '@/components/layout/PageNavigation';
import { ReleaseTimeline } from '@/components/releases/ReleaseTimeline';
import { Prose } from '@/components/ui/Prose';
import { getReleases } from '@/lib/releases';

export const metadata: Metadata = { title: 'Releases' };

export default function ReleasesPage() {
  return (
    <main className="docs-main" id="content">
      <Prose>
        <h1>Releases</h1>
        <p>Changelogs for each Jarl release.</p>
        <ReleaseTimeline releases={getReleases()} />
      </Prose>
      <PageNavigation href="/docs/releases" />
    </main>
  );
}
