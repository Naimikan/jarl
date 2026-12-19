import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { PageNavigation } from '@/components/layout/PageNavigation';
import { TableOfContents } from '@/components/layout/TableOfContents';
import { NAVIGATION } from '@/constants';
import { getDocBySlug } from '@/lib/mdx';
import { pageMetadata } from '@/lib/metadata';

interface PageProps {
  params: Promise<{ slug?: string[] }>;
}

// Only pages written in MDX: others (like /docs/releases) have their own route.
export const generateStaticParams = () =>
  NAVIGATION.flatMap((section) => section.items)
    .map((item) => item.href.replace('/docs/', ''))
    .filter((slug) => existsSync(join(process.cwd(), 'content', 'docs', slug, 'page.mdx')))
    .map((slug) => ({ slug: slug.split('/') }));

export const generateMetadata = async ({ params }: PageProps): Promise<Metadata> => {
  const { slug } = await params;

  if (!slug || slug.length === 0) {
    return {};
  }

  const path = slug.join('/');
  const { meta } = await getDocBySlug(path);

  return pageMetadata({ ...meta, path: `/docs/${path}/` });
};

export default async function DocPage({ params }: PageProps) {
  const { slug } = await params;

  if (!slug || slug.length === 0) {
    const defaultRedirectUrl = NAVIGATION.find((each) => each.label === 'Get Started')?.items[0]
      .href;

    redirect(defaultRedirectUrl ?? '/');
  }

  const path = slug.join('/');
  const href = `/docs/${path}`;

  const { Content, toc } = await getDocBySlug(path);

  if (!Content) {
    notFound();
  }

  return (
    <>
      <main className="docs-main" data-pagefind-body id="content">
        <Content />
        <PageNavigation href={href} />
      </main>
      <TableOfContents contents={toc} />
    </>
  );
}
