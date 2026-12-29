import { getLlmsFull } from '@/lib/markdown';

// Written to `out/llms-full.txt` by the static export.
export const dynamic = 'force-static';

export const GET = () =>
  new Response(getLlmsFull(), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
