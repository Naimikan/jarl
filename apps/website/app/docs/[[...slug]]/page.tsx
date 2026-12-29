import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { notFound, redirect } from 'next/navigation';
import type { Metadata } from 'next';

import { Breadcrumb } from '@/components/layout/Breadcrumb';
import { EditPageLink } from '@/components/layout/EditPageLink';
import { PageActions } from '@/components/layout/PageActions';
import { PageNavigation } from '@/components/layout/PageNavigation';
import { CompactTableOfContents, TableOfContents } from '@/components/layout/TableOfContents';
import { UnreleasedPage } from '@/components/ui/Unreleased';
import { DOCS_HOME_HREF, NAVIGATION_PAGES } from '@/constants';
import { toMarkdownPath } from '@/lib/markdown';
import { getDocBySlug } from '@/lib/mdx';
import { pageMetadata } from '@/lib/metadata';

interface PageProps {
  params: Promise<{ slug?: string[] }>;
}

// Only pages written in MDX: others (like /docs/releases) have their own route.
export const generateStaticParams = () =>
  NAVIGATION_PAGES.map((item) => item.href.replace('/docs/', ''))
    .filter((slug) => existsSync(join(process.cwd(), 'content', 'docs', slug, 'page.mdx')))
    .map((slug) => ({ slug: slug.split('/') }));

export const generateMetadata = async ({ params }: PageProps): Promise<Metadata> => {
  const { slug } = await params;

  if (!slug || slug.length === 0) {
    return {};
  }

  const path = slug.join('/');
  const { meta } = await getDocBySlug(path);

  return pageMetadata({
    ...meta,
    markdown: toMarkdownPath(`/docs/${path}`),
    path: `/docs/${path}/`,
  });
};

export default async function DocPage({ params }: PageProps) {
  const { slug } = await params;

  if (!slug || slug.length === 0) {
    redirect(DOCS_HOME_HREF);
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
        <CompactTableOfContents contents={toc} />
        <Breadcrumb href={href} />
        <Content
          components={{
            PageActions: () => (
              <>
                <PageActions markdown={toMarkdownPath(href)} />
                <UnreleasedPage href={href} />
              </>
            ),
          }}
        />
        <EditPageLink path={path} />
        <PageNavigation href={href} />
      </main>
      <TableOfContents contents={toc} />
    </>
  );
}
