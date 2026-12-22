import { IconArrowLeft } from '@tabler/icons-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

import {
  CompactTableOfContents,
  type Heading,
  TableOfContents,
} from '@/components/layout/TableOfContents';
import { ReleaseNotes, toGroupId } from '@/components/releases/ReleaseNotes';
import { Prose } from '@/components/ui/Prose';
import { pageMetadata } from '@/lib/metadata';
import { getRelease, getReleases } from '@/lib/releases';

import '../releases.css';

interface PageProps {
  params: Promise<{ version: string }>;
}

export const dynamicParams = false;

/** With `output: 'export'` the route needs at least one page: until the first release, a 404 stand-in. */
const NO_RELEASES = '_';

export const generateStaticParams = () => {
  const releases = getReleases();

  return releases.length > 0
    ? releases.map((release) => ({ version: release.slug }))
    : [{ version: NO_RELEASES }];
};

export const generateMetadata = async ({ params }: PageProps): Promise<Metadata> => {
  const release = getRelease((await params).version);

  return release
    ? pageMetadata({
        title: `v${release.version}`,
        description: `Changes in Jarl v${release.version}.`,
        path: `/docs/releases/${release.slug}/`,
      })
    : { title: 'Release' };
};

export default async function ReleasePage({ params }: PageProps) {
  const release = getRelease((await params).version);

  if (!release) {
    notFound();
  }

  const toc: Heading[] = [
    {
      depth: 1,
      value: `v${release.version}`,
      data: { id: release.slug },
      children: release.groups.map((group) => ({
        depth: 2,
        value: group.name,
        data: { id: toGroupId(group.name) },
      })),
    },
  ];

  return (
    <>
      <main className="docs-main" data-pagefind-body id="content">
        <Link className="release-back" data-pagefind-ignore href="/docs/releases">
          <IconArrowLeft aria-hidden size={16} /> All releases
        </Link>
        <CompactTableOfContents contents={toc} />
        <Prose>
          <ReleaseNotes release={release} />
        </Prose>
      </main>
      <TableOfContents contents={toc} />
    </>
  );
}
