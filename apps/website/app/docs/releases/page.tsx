import type { Metadata } from 'next';

import { PageNavigation } from '@/components/layout/PageNavigation';
import { ReleaseTimeline } from '@/components/releases/ReleaseTimeline';
import { Prose } from '@/components/ui/Prose';
import { pageMetadata } from '@/lib/metadata';
import { getReleases } from '@/lib/releases';

export const metadata: Metadata = pageMetadata({
  title: 'Releases',
  description:
    'Changelogs for each Jarl release: what changed in @jarl-ui/react and @jarl-ui/theme, grouped by component.',
  path: '/docs/releases/',
});

export default function ReleasesPage() {
  return (
    <main className="docs-main" data-pagefind-body id="content">
      <Prose>
        <h1>Releases</h1>
        <p>
          Changelogs for each Jarl release: what changed in <code>@jarl-ui/react</code> and{' '}
          <code>@jarl-ui/theme</code>, grouped by component.
        </p>
        <ReleaseTimeline releases={getReleases()} />
      </Prose>
      <PageNavigation href="/docs/releases" />
    </main>
  );
}
