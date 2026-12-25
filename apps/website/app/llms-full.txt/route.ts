import { getMarkdownPages } from '@/lib/markdown';

// Written to `out/llms-full.txt` by the static export.
export const dynamic = 'force-static';

export const GET = () =>
  new Response(
    getMarkdownPages()
      .map(({ markdown, url }) => `Source: ${url}\n\n${markdown}`)
      .join('\n---\n\n'),
    { headers: { 'content-type': 'text/plain; charset=utf-8' } },
  );
