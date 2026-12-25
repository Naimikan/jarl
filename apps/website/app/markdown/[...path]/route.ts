import { NAVIGATION_PAGES } from '@/constants';
import { getMarkdownPages, toMarkdownPath } from '@/lib/markdown';

// Written to `out/markdown/docs/…/button.md` by the static export, and moved next to the pages by
// bin/place-markdown.mjs: a route cannot share `/docs` with the pages' catch-all. In `next dev` they stay in `/markdown/docs`.
export const dynamic = 'force-static';
export const dynamicParams = false;

const toSegments = (href: string) => toMarkdownPath(href).slice(1).split('/');

export const generateStaticParams = () =>
  NAVIGATION_PAGES.map(({ href }) => ({ path: toSegments(href) }));

interface RouteContext {
  params: Promise<{ path: string[] }>;
}

export const GET = async (_request: Request, { params }: RouteContext) => {
  const path = (await params).path.join('/');
  const page = getMarkdownPages().find(({ href }) => toSegments(href).join('/') === path);

  return new Response(page?.markdown, {
    status: page ? 200 : 404,
    headers: { 'content-type': 'text/markdown; charset=utf-8' },
  });
};
