import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

import { Breadcrumb } from '@/components/layout/Breadcrumb';
import { PageActions } from '@/components/layout/PageActions';
import { PageNavigation } from '@/components/layout/PageNavigation';
import { PageSource } from '@/components/layout/PageSource';
import { CompactTableOfContents, TableOfContents } from '@/components/layout/TableOfContents';
import { UnreleasedPage } from '@/components/ui/Unreleased';
import { NAVIGATION_PAGES, REPOSITORY_URL } from '@/constants';
import { toMarkdownPath } from '@/lib/markdown';
import { getDocBySlug } from '@/lib/mdx';
import { pageMetadata } from '@/lib/metadata';
import { getPageSize } from '@/lib/sizes';

interface PageProps {
  params: Promise<{ slug: string[] }>;
}

// Only pages written in MDX: others (like /docs/releases) have their own route.
export const generateStaticParams = () =>
  NAVIGATION_PAGES.map((item) => item.href.replace('/docs/', ''))
    .filter((slug) => existsSync(join(process.cwd(), 'content', 'docs', slug, 'page.mdx')))
    .map((slug) => ({ slug: slug.split('/') }));

export const generateMetadata = async ({ params }: PageProps): Promise<Metadata> => {
  const { slug } = await params;

  const path = slug.join('/');
  const { meta } = await getDocBySlug(path);

  return pageMetadata({
    ...meta,
    markdown: toMarkdownPath(`/docs/${path}`),
    path: `/docs/${path}/`,
  });
};

const COMPONENTS = '/docs/components/';
const UTILITIES = '/docs/utilities/';

const toSource = (folder: string) => ({
  title: 'Source',
  href: `${REPOSITORY_URL}/tree/main/packages/react/src/${folder}`,
});

/** What the top of the page of a component or a utility links to, and its size. Nothing on the other pages. */
const getPageFacts = (href: string) => {
  const page = NAVIGATION_PAGES.find((each) => each.href === href);

  if (href.startsWith(COMPONENTS)) {
    const name = href.replace(COMPONENTS, '');

    if (!page?.reference) {
      throw new Error(`${href} needs a reference in NAVIGATION`);
    }

    return {
      links: [page.reference, toSource(`components/${name}`)],
      size: getPageSize(name, page.title),
    };
  }

  if (href.startsWith(UTILITIES)) {
    if (!page?.entry) {
      throw new Error(`${href} needs an entry in NAVIGATION`);
    }

    return {
      links: [toSource(`utilities/${page.entry}`)],
      size: getPageSize(page.entry, page.title),
    };
  }

  return;
};

export default async function DocPage({ params }: PageProps) {
  const { slug } = await params;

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
                <PageActions markdown={toMarkdownPath(href)} {...getPageFacts(href)} />
                <UnreleasedPage href={href} />
              </>
            ),
          }}
        />
        <PageSource markdown={toMarkdownPath(href)} path={path} />
        <PageNavigation href={href} />
      </main>
      <TableOfContents contents={toc} />
    </>
  );
}
